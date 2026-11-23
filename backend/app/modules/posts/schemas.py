
from pydantic import BaseModel, Field
from datetime import datetime


class post_create(BaseModel):
    content: str = Field(min_length=10, max_length= 5000)

class post_update(BaseModel):
    content: str = Field(min_length=10, max_length= 5000)

class author_public(BaseModel):
    id: int
    username: str
    model_config = {"from_attributes": True}

class post_response(BaseModel):
    id: int
    content: str
    created_at: datetime
    edited_at: datetime | None
    author: author_public
    model_config = {"from_attributes": True}

