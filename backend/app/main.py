import logging
import socketio
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from rate_limit import limiter
from socket_manager import sio
from modules.chat import socket_handlers
from modules.chat.router import router as chat_router
from modules.auth.router import router as auth, UPLOAD_DIR
from modules.posts.router import router as posts
from modules.search.router import router as search_router
from modules.interview.router import router as interview_router
from modules.friends.router import router as friends_router
from modules.public_api.router import keys_router, public_router
from fastapi.staticfiles import StaticFiles


app = FastAPI()
logger = logging.getLogger(__name__)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.exception("Unhandled database error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Database error"})
app.include_router(auth)
app.include_router(posts)
app.include_router(chat_router)
app.include_router(search_router)
app.include_router(interview_router)
app.include_router(friends_router)
app.include_router(keys_router)
app.include_router(public_router)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
                                                                             
socket_app = socketio.ASGIApp(sio, app, socketio_path="/sockets")
