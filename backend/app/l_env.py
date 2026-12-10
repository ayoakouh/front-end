import os
from dotenv import load_dotenv


load_dotenv()

# # Normalize env vars injected via Docker `env_file` when `.env` has spaces around `=`
# for _raw_key, _raw_val in list(os.environ.items()):
#     _clean_key = _raw_key.strip()
#     if _clean_key and _clean_key != _raw_key and _clean_key not in os.environ:
#         _val = _raw_val.strip()
#         if len(_val) >= 2 and _val[0] == _val[-1] and _val[0] in ('"', "'"):
#             _val = _val[1:-1]
#         os.environ[_clean_key] = _val

DB_URL = os.getenv("DB")

if not DB_URL:
    raise RuntimeError("DB Isn't Set.")


EMAIL_HOST = os.getenv("EMAIL_HOST", "smtp.gmail.com")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
EMAIL_USER = os.getenv("EMAIL_USER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")

if not EMAIL_USER or not EMAIL_PASSWORD:
    raise RuntimeError("EMAIL_USER and EMAIL_PASSWORD must be set in .env")


SECRET_KEY = os.getenv("SESSION_SECRET")
if not SECRET_KEY:
    raise RuntimeError("SESSION_SECRET is not set -- check backend/.env")

TOTP_ENCRYPTION_KEY = os.getenv("TOTP_ENCRYPTION_KEY", "").strip()
if not TOTP_ENCRYPTION_KEY:
    raise RuntimeError(
        "TOTP_ENCRYPTION_KEY is not set -- generate one with: "
        "python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'"
    )

COOKIE_SECURE = os.getenv("COOKIE_SECURE", "true").strip().lower() not in ("0", "false", "no", "off")

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "https://localhost:8443/auth/google/callback")
FRONTEND_URL = os.getenv("FRONTEND_URL", "https://localhost:8443")

ACCOUNT_ID = os.getenv("CLOUDFLARE_ACCOUNT_ID")
TOKEN = os.getenv("CLOUDFLARE_API_TOKEN")
# _default_cors_origins = [
#     "https://localhost:8443",
#     "http://localhost:8080",
#     # "https://localhost",
#     # "http://localhost",
#     # "http://localhost:5173",
#     # "http://127.0.0.1:5173",
# ]
# _env_cors = os.getenv("CORS_ORIGINS", "")
# CORS_ORIGINS = [o.strip() for o in _env_cors.split(",") if o.strip()] if _env_cors else list(_default_cors_origins)
# if  FRONTEND_URL not in CORS_ORIGINS:
    # CORS_ORIGINS.append(FRONTEND_URL)

CORS_ORIGINS = os.getenv("CORS_ORIGINS")

if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
     raise RuntimeError("CHECK GOOGLE CREDENTIEL must be set in .env")