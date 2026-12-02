
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.databases import db_init
from app.modules.posts.router import router as posts_router
from app.router import router as auth_router
from app.modules.friends.router import router as friends_router
from app.modules.interview.router import router as interview_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    db_init()
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(auth_router)
app.include_router(posts_router)
app.include_router(friends_router)
app.include_router(interview_router)