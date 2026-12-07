from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from l_env import DB_URL

engine = create_engine(DB_URL, echo=False, pool_pre_ping=True)
session = sessionmaker(bind=engine, autoflush=False)
class Base(DeclarativeBase):
    pass

def get_db():
    db = session()
    try:
        yield db
    finally:
        db.close()

