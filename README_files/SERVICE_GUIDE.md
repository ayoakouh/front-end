# Understanding the Router Layer (`router.py`)

This file is a comprehensive guide on how the router layer works in our FastAPI application, using a generic "Notes" app as an example. You can apply these exact concepts to building the Chat & Notifications module.

## 1. What is `router.py`?

If `service.py` is the **Chef** in the kitchen (who handles the database and logic), `router.py` is the **Waiter**.

The Waiter's job is to:
1. **Listen** for the customer's request (an incoming HTTP request like `GET`, `POST`).
2. **Authenticate** the customer (check their ID/token).
3. **Validate** the customer's exact order (JSON payloads, URL parameters).
4. **Delegate** the heavy lifting to the Chef (`service.py`).
5. **Serve** the finished result back to the customer on a nice plate (HTTP response with JSON).

**Important:** `router.py` knows absolutely nothing about SQL. It only knows about HTTP status codes (`200 OK`, `404 Not Found`), URLs, and JSON data.

---

## 2. Why do we separate Router and Service?

If we put database queries directly into `router.py`, our code becomes a messy monolith. By keeping them separate:
- **Separation of Concerns:** `router.py` handles the Internet. `service.py` handles the Database.
- **Reusability:** You can call `ConversationService.get_all(...)` from a background task, from WebSocket handlers (`socket_handlers.py`), or from `router.py` without rewriting the DB code.
- **Validation:** `router.py` uses Pydantic schemas to automatically validate incoming data before it ever reaches your DB layer.

---

## 3. The Anatomy of a Router File

To set up a router, we use FastAPI's `APIRouter`. This allows us to group related endpoints together so we can easily plug them into the main app later.

```python
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
# You would import your dependencies, schemas, and services here
from auth.main import get_db, get_current_user  # Example dependencies
from .schemas import NoteResponse, NoteCreate   # Example schemas
from .service import NoteService                # Example service

# 1. Initialize the Router
router = APIRouter(
    prefix="/notes",         # Every URL here starts with /notes
    tags=["Notes"]           # Groups these in the Swagger/OpenAPI docs
)

# 2. Define the Endpoints Below
```

---

## 4. The 5-Step Workflow of a Single Route (GET Request)

Let's look at one specific endpoint: **Fetching a single note by its ID.**

```python
@router.get("/{note_id}", response_model=NoteResponse)
def get_note(
    note_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    # Step 1: The Request arrives. FastAPI extracts the `note_id` from the URL.
    # Step 2: The Dependencies run (db session opened, user authenticated).

    # Step 3: Call the Service Layer
    note = NoteService.get_by_id(db, note_id)

    # Step 4: Handle Business/Security Logic & Errors
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    if note.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this note"
        )

    # Step 5: Return the result
    return note
```

### Detailed Breakdown:

**Step 1: The Route Decorator & Path Parameters**
- `@router.get("/{note_id}")`: Tells FastAPI "When a GET request hits `/notes/5`, route it here and extract `5` into the variable `note_id`".
- `response_model=NoteResponse`: Tells FastAPI to automatically take the database model returned at the end, run it through your Pydantic schema to filter out hidden fields (like passwords/internal IDs), and turn it into JSON.

**Step 2: Dependencies (`Depends`)**
- `db: Session = Depends(get_db)`: FastAPI calls `get_db()`, gets the DB session, and hands it to your function.
- `current_user = Depends(get_current_user)`: Extracts the JWT token from cookies/headers, validates it, and fetches the user. If they aren't logged in, FastAPI returns a `401 Unauthorized` error before your code even runs!

**Step 3: Service Execution**
- This is where you call the methods you just wrote (`ConversationService`, etc.). You simply pass `db` and the required variables.

**Step 4: Error Handling & Security**
- Services return database objects or `None`, they *do not* raise HTTP errors. Therefore, the **Router** must check what the Service returned and raise `HTTPException`s (like `404 Not Found` or `403 Forbidden`). 
- *Note for Chat: This is where you will use `ConversationService.is_participant`!*

**Step 5: Returning Data**
- Because you defined `response_model`, you just `return note`. FastAPI handles converting that SQLAlchemy object into JSON.

---

## 5. Handling JSON Bodies (POST Request)

If a user wants to *create* something, they send data in the "Body" of the HTTP request.

```python
@router.post("/", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
def create_note(
    # FastAPI automatically expects `payload` to come from the JSON body!
    payload: NoteCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Step 1 & 2: Validate. If the user sends invalid JSON, FastAPI rejects it instantly.
    
    # Step 3: Extract the data from the Pydantic schema and give it to the service
    new_note = NoteService.create(
        db=db, 
        user_id=current_user.id, 
        title=payload.title,
        content=payload.content
    )

    # Step 4 & 5: Return the newly created item
    return new_note
```

- When you put a Pydantic schema (`NoteCreate`) into the function arguments, FastAPI knows it expects a JSON body (e.g., `{"title": "Groceries", "content": "Buy milk"}`).
- You access that data using dot notation: `payload.title`.

---

## 6. Your Application: Chat & Notifications

When building `router.py` for the Chat module, you will follow this exact pattern to build endpoints like:

1. **GET `/conversations`** $\rightarrow$ calls `ConversationService.get_all(...)`
2. **GET `/conversations/{conversation_id}`** $\rightarrow$ calls `ConversationService.get_by_id`, but first uses `.is_participant(...)` to protect it!
3. **GET `/conversations/{conversation_id}/messages`** $\rightarrow$ calls `MessageService.get_history(...)`
4. **POST `/notifications/{notification_id}/read`** $\rightarrow$ calls `NotificationService.mark_read(...)`
