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

cleans:
	docker system prune -a --volumes

# only fclean (and re) deletes the database volume
fclean: clean

re: fclean db

.PHONY: all front back db restart down clean fclean re