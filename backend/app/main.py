import socketio
from fastapi import FastAPI 
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded 
from slowapi.util import get_remote_address
from socket_manager import sio
from modules.chat import socket_handlers
from modules.chat.router import router as chat_router
from modules.auth.router import router as auth, UPLOAD_DIR
from modules.posts.router import router as posts
from modules.search.router import router as search_router
from modules.interview.router import router as interview_router
from modules.friends.router import router as friends_router
from fastapi.staticfiles import StaticFiles


app = FastAPI()

limiter = Limiter(key_func=get_remote_address)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.include_router(auth)
app.include_router(posts)
app.include_router(chat_router)
app.include_router(search_router)
app.include_router(interview_router)
app.include_router(friends_router)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
                                                                             
socket_app = socketio.ASGIApp(sio, app, socketio_path="/sockets")
