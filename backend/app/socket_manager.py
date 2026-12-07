import socketio
from l_env import CORS_ORIGINS

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins=CORS_ORIGINS)




