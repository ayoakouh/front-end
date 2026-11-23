# define the shape of data returned by an API.
from pydantic import BaseModel, Field, ValidationError

class UserCreate(BaseModel):
    username: str= Field(min_length=3, max_length=50)
    email: str= Field(max_length=255)
    password: str= Field(min_length=8, max_length=128)

class UserLogin(BaseModel):
    email: str
    password: str

class UserRead(BaseModel):
    model_config = {"from_attributes": True}
    id: int
    username: str
    password: str

