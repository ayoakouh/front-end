from slowapi import Limiter
from slowapi.util import get_remote_address
from fastapi import Request

def interview_user_key(request: Request) -> str:
    user_id = getattr(request.state, "authenticated_user_id", None)
    if user_id is None:
        return f"interview-anonymous-ip:{get_remote_address(request)}"
    return f"interview-user:{user_id}"

limiter = Limiter(key_func=get_remote_address)