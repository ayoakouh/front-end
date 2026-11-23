**Title:** FastAPI + Socket.IO + React (Vite) Chat App — Full Documentation (Detailed, Easy and Simple)

**Author:** Hamza Nazir

**Date:** 10/2/2025

**Source:** [https://medium.com/@hamzanazir2872/fastapi-socket-io-react-vite-chat-app-full-documentation-detailed-easy-and-simple-6dbe80b735c6#id_token=eyJhbGciOiJSUzI1NiIsImtpZCI6ImYxMGY4NzQwNWE5NzljMWRmMzZkZjI2NjA2NzM0ZjMzY2Q4NWMyNzEiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL2FjY291bnRzLmdvb2dsZS5jb20iLCJhenAiOiIyMTYyOTYwMzU4MzQtazFrNnFlMDYwczJ0cDJhMmphbTRsamRjbXMwMHN0dGcuYXBwcy5nb29nbGV1c2VyY29udGVudC5jb20iLCJhdWQiOiIyMTYyOTYwMzU4MzQtazFrNnFlMDYwczJ0cDJhMmphbTRsamRjbXMwMHN0dGcuYXBwcy5nb29nbGV1c2VyY29udGVudC5jb20iLCJzdWIiOiIxMTAxMTQ1ODExNzY2NjMzOTYxNjMiLCJlbWFpbCI6ImFuYXNlbG1lbmRpbGkxM0BnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwibmJmIjoxNzg5NTc0NTA0LCJuYW1lIjoiYW5hcyBlbG1lbmRpbGkiLCJwaWN0dXJlIjoiaHR0cHM6Ly9saDMuZ29vZ2xldXNlcmNvbnRlbnQuY29tL2EvQUNnOG9jS1U3eXY5ZzNoRXE0NGlyb19LOXV2Y0pjcDNPcTJNa0pUazdabXgybE4xd2xpdjRRPXM5Ni1jIiwiZ2l2ZW5fbmFtZSI6ImFuYXMiLCJmYW1pbHlfbmFtZSI6ImVsbWVuZGlsaSIsImlhdCI6MTc4OTU3NDgwNCwiZXhwIjoxNzg5NTc4NDA0LCJqdGkiOiIwZjlkYjhlYzA1ZGZkNjk3ZDFhMzU4NmZjYzRmOWI5YjIxZDMxZGEwIn0.emVZl3wJYJCbnmZE_1BPMV7FIFi7v2BoH1Iw7hB12YXo3Qw38UoJczE-Wp2c6wnB1uZm3DU3G5hpfxQaleGQw6Q1EaFpB5B6ZjlO21euupj-HFy6LnSSsM7JgbC3dMu6sIfncFE5BxoXnTmhRTF2D69BOuu7fAuK66HfaKfjwJLJbERQOH6P3xv6YuYOR930aQRofEyKs2MDNUZ0s3QDnW-13TEQ1agI0QuK2jz6fQbjbSoFTjMCjUUz33uvtjpnZcXQ0tNMcLVXiE2ST9PXW3nG80rcXFy_8drJBe33dBhsM6yy_U2bNL8uICPX-AYq7hteM_pbWNApY2P-vvZQeA](https://medium.com/@hamzanazir2872/fastapi-socket-io-react-vite-chat-app-full-documentation-detailed-easy-and-simple-6dbe80b735c6#id_token=eyJhbGciOiJSUzI1NiIsImtpZCI6ImYxMGY4NzQwNWE5NzljMWRmMzZkZjI2NjA2NzM0ZjMzY2Q4NWMyNzEiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL2FjY291bnRzLmdvb2dsZS5jb20iLCJhenAiOiIyMTYyOTYwMzU4MzQtazFrNnFlMDYwczJ0cDJhMmphbTRsamRjbXMwMHN0dGcuYXBwcy5nb29nbGV1c2VyY29udGVudC5jb20iLCJhdWQiOiIyMTYyOTYwMzU4MzQtazFrNnFlMDYwczJ0cDJhMmphbTRsamRjbXMwMHN0dGcuYXBwcy5nb29nbGV1c2VyY29udGVudC5jb20iLCJzdWIiOiIxMTAxMTQ1ODExNzY2NjMzOTYxNjMiLCJlbWFpbCI6ImFuYXNlbG1lbmRpbGkxM0BnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwibmJmIjoxNzg5NTc0NTA0LCJuYW1lIjoiYW5hcyBlbG1lbmRpbGkiLCJwaWN0dXJlIjoiaHR0cHM6Ly9saDMuZ29vZ2xldXNlcmNvbnRlbnQuY29tL2EvQUNnOG9jS1U3eXY5ZzNoRXE0NGlyb19LOXV2Y0pjcDNPcTJNa0pUazdabXgybE4xd2xpdjRRPXM5Ni1jIiwiZ2l2ZW5fbmFtZSI6ImFuYXMiLCJmYW1pbHlfbmFtZSI6ImVsbWVuZGlsaSIsImlhdCI6MTc4OTU3NDgwNCwiZXhwIjoxNzg5NTc4NDA0LCJqdGkiOiIwZjlkYjhlYzA1ZGZkNjk3ZDFhMzU4NmZjYzRmOWI5YjIxZDMxZGEwIn0.emVZl3wJYJCbnmZE_1BPMV7FIFi7v2BoH1Iw7hB12YXo3Qw38UoJczE-Wp2c6wnB1uZm3DU3G5hpfxQaleGQw6Q1EaFpB5B6ZjlO21euupj-HFy6LnSSsM7JgbC3dMu6sIfncFE5BxoXnTmhRTF2D69BOuu7fAuK66HfaKfjwJLJbERQOH6P3xv6YuYOR930aQRofEyKs2MDNUZ0s3QDnW-13TEQ1agI0QuK2jz6fQbjbSoFTjMCjUUz33uvtjpnZcXQ0tNMcLVXiE2ST9PXW3nG80rcXFy_8drJBe33dBhsM6yy_U2bNL8uICPX-AYq7hteM_pbWNApY2P-vvZQeA)

---

# Page Structure Map
```text
FastAPI + Socket.IO + React (Vite) Chat App — Full Documentation (Detailed, Easy and Simple)
├── 🔹 Project structure (what goes where)
├── Key concepts (short explanations)
├── Backend — Full annotated code and explanation
├── `server/main.py`
└── 
    ├── What does this mean?
    ├── `sio = socketio.AsyncServer(...)`
    └── Frontend (React + Vite)
```

---

3 min read

Oct 2, 2025

This document is an expanded, line-by-line explanation of a small real-time chat project using **FastAPI** (backend) with **python-socketio** (Socket.IO server) and **React + Vite** (frontend) with **socket.io-client**.

It includes: project structure, exact commands, full annotated code for backend and frontend, explanations of every important concept, debugging tips, and production notes.

## 🔹 Project structure (what goes where)

chatapp\_react\_fastapi/  
├── server/                   
│   ├── main.py               
│   └── venv/                 
│  
├── frontend/                 
│   ├── index.html  
│   ├── package.json  
│   └── src/  
│       ├── main.jsx          
│       └── App.jsx         

## Key concepts (short explanations)

**ASGI** — asynchronous server gateway interface. FastAPI is ASGI-compatible and python-socketio can run as an ASGI app (so both HTTP routes and Socket.IO can co-exist).

**Socket.IO** **vs WebSocket** — Socket.IO is **not just WebSocket**. It’s a higher-level library that **uses WebSocket under the hood** (when possible) but also supports **long-polling** as a fallback. It adds extra features like:

-   automatic reconnection
-   rooms
-   namespaces
-   custom events

So when you see:

transports: \["websocket"\]

it means: _“Force the client to try only WebSocket transport”_. Normally, Socket.IO will try polling first, then upgrade to WebSocket. You don’t have to force it, but developers sometimes add this option to skip polling and go straight to WebSockets.

In summary: you **are using** **Socket.IO**, not raw WebSockets. But Socket.IO internally may use WebSocket as the transport. That’s why `transports: ["websocket"]` appears in code.

**CORS (Cross-Origin Resource Sharing)** — browsers restrict cross-origin requests unless server sends `Access-Control-Allow-Origin`. When using a frontend dev server (Vite) on `http://localhost:5173` and backend on `http://127.0.0.1:8000`, the backend must explicitly allow that origin.

`**uvicorn main:socket_app**` **vs** `**uvicorn main:app**` — If you mount Socket.IO with `socketio.ASGIApp(...)`, you must run the ASGI object that contains socket handling. If you run `main:app` (FastAPI app only), the `/socket.io/` path will not be served → 404.

## Backend — Full annotated code and explanation

**Install packages (recommended in a venv):**

pip install fastapi uvicorn python-socketio\[asgi\]

## `server/main.py`

import uvicorn  
import socketio  
from fastapi import FastAPI  
from fastapi.middleware.cors import CORSMiddleware

FRONTEND\_ORIGINS = \["<http://localhost:5173>"\]\# -----------------------------  
\# AsyncServer explained  
\# -----------------------------  
\# sio = socketio.AsyncServer(cors\_allowed\_origins=FRONTEND\_ORIGINS, async\_mode="asgi")  
#  
\# - AsyncServer: the main Socket.IO server object.  
\# - cors\_allowed\_origins=FRONTEND\_ORIGINS: allows frontend browser at this origin.  
\# - async\_mode="asgi": tells python-socketio to run in ASGI mode (for FastAPI).sio = socketio.AsyncServer(cors\_allowed\_origins=FRONTEND\_ORIGINS, async\_mode="asgi")app = FastAPI()  
socket\_app = socketio.ASGIApp(sio, other\_asgi\_app=app)app.add\_middleware(  
    CORSMiddleware,  
    allow\_origins=FRONTEND\_ORIGINS,  
    allow\_credentials=True,  
    allow\_methods=\["\*"\],  
    allow\_headers=\["\*"\],  
)@app.get("/")  
async def root():  
    return {"message": "Socket.IO server running!"}@sio.event  
async def connect(sid, environ):  
    print("🔌 Client connected:", sid)@sio.event  
async def disconnect(sid):  
    print("❌ Client disconnected:", sid)@sio.event  
async def chat\_message(sid, data):  
    print(f"💬 {sid} says: {data}")  
    await sio.emit("chat\_message", {"sid": sid, "message": data})if \_\_name\_\_ == "\_\_main\_\_":  
    uvicorn.run("main:socket\_app", host="127.0.0.1", port=8000, reload=True)

## What does this mean?

## `sio = socketio.AsyncServer(...)`

1.  `**socketio.AsyncServer**`

-   Creates a Socket.IO server that supports async functions.
-   Without this, you can’t declare `async def` event handlers.

1.  `**cors_allowed_origins=FRONTEND_ORIGINS**`

-   Controls which frontend origins (domains/ports) can open a Socket.IO connection.
-   Example: if frontend runs at `http://localhost:5173`, we must list it here.

1.  `**async_mode="asgi"**`

-   Tells python-socketio to run in ASGI mode.
-   This is crucial because FastAPI runs as ASGI. This makes Socket.IO compatible with FastAPI.

In simple words: this line **creates the** **Socket.IO** **server, allows the React origin, and ensures it integrates with FastAPI.**

## Frontend (React + Vite)

import { useEffect, useState, useRef } from "react";  
import { io } from "socket.io-client";

export default function App() {  
  const \[messages, setMessages\] = useState(\[\]);  
  const \[input, setInput\] = useState("");  
  const socketRef = useRef(null);  useEffect(() => {  
    const socket = io("<http://127.0.0.1:8000>", {  
      path: "/socket.io/",  
      transports: \["websocket"\], // force WebSocket (optional)  
    });  
    socketRef.current = socket;    socket.on("connect", () => console.log("✅ Connected", socket.id));    socket.on("chat\_message", (data) => {  
      setMessages((prev) => \[...prev, \`${data.sid}: ${data.message}\`\]);  
    });    return () => socket.disconnect();  
  }, \[\]);  function sendMessage() {  
    if (socketRef.current && input.trim()) {  
      socketRef.current.emit("chat\_message", input);  
      setInput("");  
    }  
  }  return (  
    <div>  
      <h1>Chat</h1>  
      <div>  
        {messages.map((m, i) => (  
          <div key={i}>{m}</div>  
        ))}  
      </div>  
      <input value={input} onChange={(e) => setInput(e.target.value)} />  
      <button onClick={sendMessage}>Send</button>  
    </div>  
  );  
}

Recap:

-   You are **not using raw WebSockets**.
-   You are **using** **Socket.IO**, which may use WebSocket internally.
-   The `transports: ["websocket"]` option just tells Socket.IO client to **skip polling and use only WebSocket**.
-   Removing it will still work (Socket.IO will try polling then upgrade to WebSocket automatically).
