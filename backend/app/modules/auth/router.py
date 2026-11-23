from fastapi import APIRouter, status
from .schemas import UserRead
from .pages import get_users, test, create_user, login, logout, me
from fastapi.responses import HTMLResponse, PlainTextResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from .crypt import PUBLIC_KEY_PEM  

router = APIRouter(prefix="/auth", tags=["auth"])


limiter = Limiter(key_func=get_remote_address)


router.get("/users", response_model=list[UserRead])(get_users)

router.get("/auth/me", response_model=UserRead)(me)

router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)(logout)

router.get("/", response_class=HTMLResponse)(test)

router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)(create_user)

router.post("/auth/login", response_model=UserRead)(limiter.limit("5/minute")(login))

@router.get("/crypto/public-key", response_class=PlainTextResponse)
async def public_key() -> str:
    return PUBLIC_KEY_PEM