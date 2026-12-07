import smtplib
from email.message import EmailMessage
from l_env import EMAIL_HOST, EMAIL_PASSWORD, EMAIL_PORT, EMAIL_USER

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