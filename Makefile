all:db

db:
	docker compose -f docker-compose.yml up -d 
	@echo "App is up: https://localhost:8443  (HTTP 8080 redirects to HTTPS)"

restart:
	docker compose -f docker-compose.yml restart

down:
	docker compose -f docker-compose.yml down

clean: down
	docker compose -f docker-compose.yml down --rmi all

cleans: down
	docker system prune -a --volumes --force

# only fclean (and re) deletes the database volume
fclean: clean

re: fclean db

# Run every backend test file one by one and show what broke (T=part-of-a-file-name to filter):
#   make test
#   make test T=conversation
test:
	@bash scripts/run_tests.sh "$(T)"

# Full check of all the fixes on the running stack: unit tests, live API + sockets, frontend, nginx.
check:
	@bash scripts/check_fixes.sh

.PHONY: all front back db restart down clean fclean re test check