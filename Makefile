.PHONY: tidy up docker dev

tidy:
	@echo "Running Prettier..."
	npx prettier --write .
	@echo "Running ESLint..."
	npx eslint --fix .
	@echo "Running TypeScript type check..."
	npx tsc -b
	@echo "All checks passed."

up:
	@echo "Checking required tools..."
	@echo ""
	@if command -v node >/dev/null 2>&1; then \
		echo "node: $$(node --version)"; \
	else \
		echo "node: NOT FOUND"; \
		read -p "Install node via brew? [y/N] " yn; \
		if [ "$$yn" = "y" ] || [ "$$yn" = "Y" ]; then \
			brew install node; \
		else \
			echo "Skipping node install. node is required to continue."; \
			exit 1; \
		fi; \
	fi
	@if command -v docker >/dev/null 2>&1; then \
		echo "docker: $$(docker --version | head -c 40)"; \
	else \
		echo "docker: NOT FOUND (optional, needed for 'make docker')"; \
		read -p "Install Docker via brew? [y/N] " yn; \
		if [ "$$yn" = "y" ] || [ "$$yn" = "Y" ]; then \
			brew install --cask docker; \
		else \
			echo "Skipping Docker install."; \
		fi; \
	fi
	@echo ""
	@echo "Installing npm dependencies..."
	npm install
	@echo ""
	@echo "Setting up git hooks..."
	npx husky
	@echo ""
	@echo "Setup complete."

docker:
	docker build -t complex-analysis .
	@echo "Starting server on http://localhost:8080"
	docker run --rm -p 8080:80 complex-analysis

dev:
	npx vite
