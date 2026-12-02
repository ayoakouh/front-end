# all:up
# 	@echo "Run backend"
# 	cd backend/app && uvicorn main:app --reload --port 8000 &
# 	@echo "Run frontend"
# 	cd frontend && npm run dev

# front:
# 	@echo "Run frontend"
# 	cd frontend && npm run dev

# back:
# 	@echo "Run backend"
# 	cd backend/app && 
# up:
# 	@mkdir -p /home/${USER}/data/postgres
# 	@docker compose -f docker_compose.yml up -d
# 	@echo "Waiting for PostgreSQL..."
# 	sleep 2
# 	@echo "PostgreSQL is ready!"

# restart:
# 	docker compose -f docker_compose.yml restart

# down:
# 	docker compose -f docker_compose.yml down

# clean: down
# 	docker compose -f docker_compose.yml down -v --rmi all

# fclean: clean
# 	sudo rm -fr /home/${USER}/data
# # 	rm -fr /home/${USER}/data


# re: fclean up


# # DOCKER ?= $(or $(shell command -v docker 2>/dev/null),$(firstword $(wildcard /usr/bin/docker /usr/local/bin/docker $(HOME)/.local/bin/docker)),docker)
# # BACKEND_PORT ?= 8000
# # POSTGRES_IMAGE ?= postgres:18-bookworm
# # POSTGRES_CONTAINER ?= trancc-postgres18

# # COMPOSE = printf '%s\n' 'services:' '  postgresql:' '    image: $(POSTGRES_IMAGE)' | "$(DOCKER)" compose -f docker_compose.yml -f -
# # BACKEND = cd backend && exec ./.venv/bin/python -m uvicorn app.main:app --reload --port $(BACKEND_PORT)
# # FRONTEND = cd frontend && exec npm run dev

# # .PHONY: all apps front back up down restart re clean fclean check-docker

# # all: up
# # 	@$(MAKE) apps

# # apps:
# # 	@echo "Starting FastAPI on port $(BACKEND_PORT)"
# # 	@($(BACKEND)) & backend_pid=$$!; \
# # 	trap 'kill "$$backend_pid" 2>/dev/null || true; wait "$$backend_pid" 2>/dev/null || true' EXIT; \
# # 	trap 'exit 130' INT; \
# # 	trap 'exit 143' TERM; \
# # 	for attempt in $$(seq 1 30); do \
# # 		kill -0 "$$backend_pid" 2>/dev/null || exit 1; \
# # 		if curl -fs --max-time 1 -o /dev/null "http://127.0.0.1:$(BACKEND_PORT)/openapi.json"; then \
# # 			echo "Starting Vite"; ($(FRONTEND)); exit $$?; \
# # 		fi; \
# # 		sleep 1; \
# # 	done; \
# # 	echo "FastAPI did not become ready. Check its startup output above." >&2; exit 1

# # front:
# # 	$(FRONTEND)

# # back:
# # 	$(BACKEND)

# # check-docker:
# # 	@command -v "$(DOCKER)" >/dev/null 2>&1 || { \
# # 		echo "Docker CLI not found. Use a Docker-enabled terminal or pass DOCKER=/path/to/docker." >&2; \
# # 		echo "If PostgreSQL is already running, use make apps." >&2; exit 127; \
# # 	}
# # 	@"$(DOCKER)" info --format '{{.ServerVersion}}' >/dev/null

# # up: check-docker
# # 	@set -e; \
# # 	if "$(DOCKER)" container inspect "$(POSTGRES_CONTAINER)" >/dev/null 2>&1; then \
# # 		"$(DOCKER)" start "$(POSTGRES_CONTAINER)" >/dev/null; \
# # 		database="$(POSTGRES_CONTAINER)"; \
# # 	else \
# # 		mkdir -p "/home/$$USER/data/postgres"; \
# # 		$(COMPOSE) up -d postgresql; \
# # 		database=$$($(COMPOSE) ps -q postgresql); \
# # 	fi; \
# # 	echo "Waiting for PostgreSQL..."; \
# # 	for attempt in $$(seq 1 30); do \
# # 		if "$(DOCKER)" exec "$$database" pg_isready -h 127.0.0.1 -q; then \
# # 			echo "PostgreSQL is ready!"; exit 0; \
# # 		fi; \
# # 		sleep 1; \
# # 	done; \
# # 	"$(DOCKER)" logs --tail 40 "$$database"; exit 1

# # down: check-docker
# # 	@$(COMPOSE) stop
# # 	@if "$(DOCKER)" container inspect "$(POSTGRES_CONTAINER)" >/dev/null 2>&1; then \
# # 		"$(DOCKER)" stop "$(POSTGRES_CONTAINER)"; \
# # 	fi

# # restart: down
# # 	@$(MAKE) up

# # re: down
# # 	@$(MAKE) all

# # # These aliases stop services and preserve database data.
# # clean fclean: down
all:db
	@echo "Run backend"
	cd backend/app && uvicorn main:app --reload --port 8000 &
	@echo "Run frontend"
	cd frontend && npm run dev

front:
	@echo "Run frontend"
	cd frontend && npm run dev

back:
	@echo "Run backend"
	cd backend/app && alembic upgrade head && uvicorn main:app --reload --port 8000
db:
	@mkdir -p /home/${USER}/data/postgres
	@docker compose -f docker_compose.yml up -d
	@echo "Waiting for PostgreSQL..."
	sleep 2
	@echo "PostgreSQL is ready!"

restart:
	docker compose -f docker_compose.yml restart

down:
	docker compose -f docker_compose.yml down

clean: down
	docker compose -f docker_compose.yml down -v --rmi all

fclean: clean
	sudo rm -fr /home/${USER}/data
# 	rm -fr /home/${USER}/data


re: fclean db