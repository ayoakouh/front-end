# import os
# from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.l_env import DB_URL
# import psycopg

# load_dotenv()

# DB_URL = os.getenv("DB")

# if not DB_URL:
#     raise RuntimeError("DB Isn't Set.")

engine = create_engine(DB_URL, echo=False, pool_pre_ping=True)
session = sessionmaker(bind=engine, autoflush=False)
# session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
# Base = DeclarativeBase()
class Base(DeclarativeBase):
    pass

def get_db():
    db = session()
    try:
        yield db
    finally:
        db.close()


#def the init for db

def db_init():
    Base.metadata.create_all(bind=engine)