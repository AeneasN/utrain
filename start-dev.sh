#!/bin/bash

# Trainer App - Development Startup Script
# This script starts all services in separate terminal windows

echo "🚀 Starting Trainer App Development Environment..."
echo ""

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Secrets come from .env (git-ignored)
if [ ! -f "$PROJECT_ROOT/.env" ]; then
    echo "❌ No .env file found. Create one with: cp .env.example .env  (then fill in the values)"
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

# Start Docker Compose in background
echo "📦 Starting Docker (PostgreSQL + pgAdmin)..."
cd "$PROJECT_ROOT"
docker-compose up -d
echo "✅ Docker services started"
echo "   - PostgreSQL: localhost:5432"
echo "   - pgAdmin: http://localhost:5050"
echo ""

# Wait a bit for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
sleep 3

# Start Backend
echo "☕ Starting Spring Boot Backend..."
cd "$PROJECT_ROOT/backend"
osascript -e "tell app \"Terminal\" to do script \"cd '$PROJECT_ROOT/backend' && ./gradlew bootRun\"" > /dev/null 2>&1
echo "✅ Backend starting in new terminal"
echo "   - API: http://localhost:8080"
echo "   - Swagger: http://localhost:8080/swagger-ui/index.html"
echo ""

# Wait a bit for backend to start
echo "⏳ Waiting for backend to initialize..."
sleep 5

# Start Frontend
echo "🎨 Starting Expo Frontend..."
cd "$PROJECT_ROOT/frontend"
osascript -e "tell app \"Terminal\" to do script \"cd '$PROJECT_ROOT/frontend' && npm run web\"" > /dev/null 2>&1
echo "✅ Frontend starting in new terminal"
echo "   - Web: http://localhost:8081 (or check terminal)"
echo ""

echo "✨ All services starting!"
echo ""
echo "To stop everything:"
echo "  - Press Ctrl+C in each terminal"
echo "  - Run: ./stop-dev.sh (preserves Docker containers)"
echo ""
echo "Note: Docker containers are preserved when stopping,"
echo "      so pgAdmin server configurations will persist."
echo ""

