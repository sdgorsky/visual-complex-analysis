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
	@command -v node >/dev/null 2>&1 || { echo "node: NOT FOUND"; MISSING=1; }
	@command -v npm >/dev/null 2>&1 || { echo "npm: NOT FOUND"; MISSING=1; }
	@command -v docker >/dev/null 2>&1 || { echo "docker: NOT FOUND (optional, needed for 'make docker')"; }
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
