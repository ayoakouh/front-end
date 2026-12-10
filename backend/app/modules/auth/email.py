import smtplib
from email.message import EmailMessage
from l_env import EMAIL_HOST, EMAIL_PASSWORD, EMAIL_PORT, EMAIL_USER


def _send_email(to_email: str, subject: str, body: str) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = EMAIL_USER
    msg["To"] = to_email
    msg.set_content(body)
    with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT, timeout=20) as s:
        s.starttls()
        s.login(EMAIL_USER, EMAIL_PASSWORD)
        s.send_message(msg)


def mail_sender(to_email: str, code: str) -> None:
    _send_email(
        to_email,
        "Your reset code",
        f"Your password reset code is: {code}\n\n"
        f"This code expires in 10 minutes. If you didn't request a reset, ignore this email.",
    )


def send_delete_code_email(to_email: str, code: str) -> None:
    _send_email(
        to_email,
        "Your account deletion verification code",
        f"Your account deletion verification code is: {code}\n\n"
        f"This code expires in 10 minutes. If you didn't request to delete your account, "
        f"ignore this email and secure your account immediately.",
    )