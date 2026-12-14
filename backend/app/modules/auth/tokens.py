import jwt
from datetime import datetime, timezone, timedelta
from l_env import SECRET_KEY


ACCESS_TTL = timedelta(minutes=10)
REFRESH_TTL = timedelta(minutes=20)
REFRESH_MAX_AGE = int(REFRESH_TTL.total_seconds())
TWO_FA_TTL = timedelta(minutes=5)

def ac_token(user_id: int, token_v: int, cr:bool) -> str:
    x = datetime.now(timezone.utc)
    
    ttl = ACCESS_TTL if cr else REFRESH_TTL

    payload = { "sub": str(user_id), "tv": token_v, "type":"access" if cr else "refresh", "iat":x, "exp": x + ttl}
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def make_2fa_token(user_id: int, token_v: int) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "tv": token_v,
        "type": "2fa_pending",
        "iat": now,
        "exp": now + TWO_FA_TTL,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")

def decode_token(token: str, expected_type: str) -> dict | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"], options={"require": ["sub", "tv", "type", "exp"]})
    except jwt.PyJWTError:
        return None
    if payload.get("type") != expected_type:
        return None
    return payload
