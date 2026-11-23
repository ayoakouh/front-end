import jwt
from datetime import datetime, timezone, timedelta
from app.l_env import SECRET_KEY


ACCESS_TTL = timedelta(minutes=10)
REFRESH_TTL = timedelta(days=2)

# the third param will differ from create and refresh
def ac_token(user_id: int, token_v: int, cr:bool) -> str:
    x = datetime.now(timezone.utc)
    
    ttl = ACCESS_TTL if cr else REFRESH_TTL

    payload = { "sub": str(user_id), "tv": token_v, "type":"access" if cr else "refresh", "iat":x, "exp": x + ttl}
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

def decode_token(token: str, expected_type: str) -> dict | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    if payload.get("type") != expected_type:
        return None
    return payload

