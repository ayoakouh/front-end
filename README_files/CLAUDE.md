# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

*   `make up`: Builds and starts the entire application, including the PostgreSQL database, FastAPI backend, and Next.js frontend.
*   `make backend`: Starts only the FastAPI backend with hot-reloading.
*   `make frontend`: Starts only the Next.js frontend with hot-reloading.
*   `make db`: Starts only the PostgreSQL database.
*   `make down`: Stops all running services (backend, frontend, and database).
*   `make clean`: Stops and removes all Docker containers, networks, and images.
*   `make re`: Performs a full rebuild and restart of the entire application (cleans, then builds and brings up).

## Architecture and Repository Structure

### Scope
This repository currently contains architectural roadmaps and planning documentation for a 5-person team building a modular monolith project (FastAPI/Next.js).

### Planning Documents
- `architecture-and-repo-structure.md`: FastAPI modular monolith with a Next.js frontend and PostgreSQL.
- `ft-transcendence-roadmap.md`: Overall team roadmap.
- `person5-backend-15-day-roadmap.md` & `person5-chat-notifications-roadmap.md`: Specific module roadmaps.


### Core Components
- **FastAPI Backend**: Located in the `auth/` directory. Uses `uvicorn` for serving. (Note: The `Makefile` shows `auth` as a backend service. This suggests that the main backend application resides there.)
- **Next.js Frontend**: Located in the `frontend/` directory. Uses `npm run dev` for development.
- **PostgreSQL Database**: Managed via Docker Compose in the `Postgresql/` directory.
