import os
from dotenv import load_dotenv


load_dotenv()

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


# FORTYTWO_CLIENT_ID = os.getenv("FORTYTWO_CLIENT_ID")
# FORTYTWO_CLIENT_SECRET = os.getenv("FORTYTWO_CLIENT_SECRET")
# FORTYTWO_REDIRECT_URI = os.getenv("FORTYTWO_REDIRECT_URI", "https://crispy-fortnight-jv5wr7q9xvxf56q7-8000.app.github.dev/auth/42/callback")
# FRONTEND_URL = os.getenv("FRONTEND_URL", "https://crispy-fortnight-jv5wr7q9xvxf56q7-8000.app.github.dev")

# if not FORTYTWO_CLIENT_ID or not FORTYTWO_CLIENT_SECRET:
#     raise RuntimeError("FORTYTWO_CLIENT_ID and FORTYTWO_CLIENT_SECRET must be set in .env")