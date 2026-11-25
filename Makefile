# Space War: everything runs inside Docker, no local Node needed.

PORT ?= 8080
DEV_PORT ?= 5173

# Containers run as your user so generated files are owned by you.
export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)
export PORT
export DEV_PORT

COMPOSE := docker compose
RUN := $(COMPOSE) run --rm tools

.DEFAULT_GOAL := help

.PHONY: help install dev build test test-watch lint format typecheck assets assets-clean up down logs smoke shell clean

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36mmake %-13s\033[0m %s\n", $$1, $$2}'

# Install dependencies whenever the lockfile changes.
node_modules/.package-lock.json: package.json package-lock.json
	$(COMPOSE) build tools
	$(RUN) npm ci
	@touch $@

install: node_modules/.package-lock.json ## Install npm dependencies (inside Docker)

dev: install ## Start the Vite dev server with hot reload (default http://localhost:5173)
	@echo "Dev server: http://localhost:$(DEV_PORT)"
	$(COMPOSE) up dev

build: install ## Type-check and build the production bundle into dist/
	$(RUN) npm run build

test: install ## Run the unit tests
	$(RUN) npm test

test-watch: install ## Run the unit tests in watch mode
	$(RUN) npm run test:watch

lint: install ## Type-check, ESLint and Prettier check
	$(RUN) npm run lint

format: install ## Auto-format with Prettier and apply ESLint fixes
	$(RUN) npm run format

typecheck: install ## Type-check only
	$(RUN) npm run typecheck

assets: install ## Process assets-src/*.png into public/assets/
	$(RUN) npm run assets

assets-clean: install ## Like assets, and delete processed images whose source is gone
	$(RUN) npm run assets -- --clean

up: ## Build and start the production container (default http://localhost:8080)
	$(COMPOSE) up -d --build web
	@echo "Space War is running at http://localhost:$(PORT)"

down: ## Stop all containers
	$(COMPOSE) down --remove-orphans

logs: ## Follow container logs
	$(COMPOSE) logs -f

smoke: install up ## Scripted headless play session against the prod build (fails on console errors)
	$(COMPOSE) run --rm smoke

shell: install ## Open a shell in the Node tools container
	$(COMPOSE) run --rm tools sh

clean: ## Remove build output, test output and node_modules/
	rm -rf dist coverage test-results node_modules
