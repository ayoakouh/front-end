import base64
import hashlib
import os

import pyotp
import segno
from cryptography.fernet import Fernet, InvalidToken

from l_env import SECRET_KEY

TOTP_ISSUER = "Verity"


def _get_fernet() -> Fernet:
    explicit_key = os.getenv("TOTP_ENCRYPTION_KEY")
    if explicit_key:
        return Fernet(explicit_key.encode())
    digest = hashlib.sha256(f"verity-totp:{SECRET_KEY}".encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def generate_totp_secret() -> str:
    return pyotp.random_base32()


def encrypt_totp_secret(secret: str) -> str:
    return _get_fernet().encrypt(secret.encode()).decode()


def decrypt_totp_secret(encrypted: str) -> str | None:
    try:
        return _get_fernet().decrypt(encrypted.encode()).decode()
    except InvalidToken:
        return None


def build_otpauth_uri(secret: str, email: str) -> str:
    return pyotp.TOTP(secret).provisioning_uri(name=email, issuer_name=TOTP_ISSUER)


def build_qr_data_uri(otpauth_uri: str) -> str:
    qr = segno.make(otpauth_uri, error="m")
    return qr.svg_data_uri(scale=6, border=2, dark="#0E0F13", light="#FFFFFF")


def verify_totp_code(secret: str, code: str) -> bool:
    cleaned = code.strip()
    if len(cleaned) != 6 or not cleaned.isdigit():
        return False
    return bool(pyotp.TOTP(secret).verify(cleaned, valid_window=1))
