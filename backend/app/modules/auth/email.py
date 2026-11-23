# import os
import smtplib
from email.message import EmailMessage
# from dotenv import load_dotenv
from app.l_env import EMAIL_HOST, EMAIL_PASSWORD, EMAIL_PORT, EMAIL_USER
# load_dotenv()

# EMAIL_HOST = os.getenv("EMAIL_HOST", "stmp.gmail.com")
# EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
# EMAIL_USER = os.getenv("EMAIL_USER")
# EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")

# if not EMAIL_USER or not EMAIL_PASSWORD:
#     raise RuntimeError("EMAIL_USER and EMAIL_PASSWORD must be set in .env")

def mail_sender(to_email: str, code:str) -> None:
    msg = EmailMessage()
    msg["Subject"] = "Your reset code"
    msg["From"] = EMAIL_USER
    msg["To"] = to_email
    msg.set_content(
        f"Your password reset code is: {code}\n\n"
        f"This code expires in 10 minutes. If you didn't request a reset, ignore this email."
    )
    with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT, timeout=20) as s:
        s.starttls()
        s.login(EMAIL_USER, EMAIL_PASSWORD)
        s.send_message(msg)

# def send_mail(to_email: str, code: str) -> None:
#     try:
#         mail_sender(to_email, code)
#     except Exception as e:
#         print(f"[WARN] mail send failed for {to_email}: {e}")