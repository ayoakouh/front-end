from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class FriendRequestCreate(BaseModel):
    """Validate the recipient, the sender comes from authentication."""
    model_config = ConfigDict(extra="forbid")
    receiver_id: int = Field(gt=0, strict=True)

class FriendshipRead(BaseModel):
    """Return a saved friendship using its database attributes."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    requester_id: int
    receiver_id: int
    status: Literal["pending", "accepted", "declined"]
    created_at: datetime
    updated_at: datetime



# - FriendPersonRead describes the two person fields a card needs. 
# from_attributes=True lets Pydantic read id and username directly 
# from a database user object
class FriendPersonRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str


# - FriendshipListItem(FriendshipRead) inherits the fields you 
# already defined in FriendshipRead. That gives it the friendship
#  ID, sender ID, receiver ID, status, and dates without typing them again.

# - other_user adds the person Ayoub should see on the card. For an 
# incoming request, that’s the sender. For an accepted connection,
# it’s the person on the other side.


class FriendshipListItem(FriendshipRead):
    other_user: FriendPersonRead
