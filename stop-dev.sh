#!/bin/bash

# Trainer App - Stop Development Environment

echo "🛑 Stopping Trainer App services..."
echo ""

# Stop Docker (without removing containers to preserve pgAdmin config)
echo "📦 Stopping Docker services (PostgreSQL + pgAdmin)..."
cd "$(dirname "$0")"
docker-compose stop
echo "✅ Docker services stopped (containers preserved)"
echo ""

# Stop Backend (Spring Boot)
echo "☕ Stopping Spring Boot backend..."
# Find Java processes running Gradle/Spring Boot for this project
BACKEND_PIDS=$(ps aux | grep -E "[g]radle.*bootRun|[j]ava.*trainer-app" | awk '{print $2}')
if [ -n "$BACKEND_PIDS" ]; then
    echo "$BACKEND_PIDS" | xargs kill -9 2>/dev/null
    echo "✅ Backend stopped"
else
    echo "ℹ️  No backend process found"
fi
echo ""

# Stop Frontend (Expo/Node)
echo "🎨 Stopping Expo frontend..."
# Find Node processes running Expo
FRONTEND_PIDS=$(ps aux | grep -E "[n]ode.*expo|[n]pm.*web" | awk '{print $2}')
if [ -n "$FRONTEND_PIDS" ]; then
    echo "$FRONTEND_PIDS" | xargs kill -9 2>/dev/null
    echo "✅ Frontend stopped"
else
    echo "ℹ️  No frontend process found"
fi
echo ""

# Also kill any processes on the ports (in case something is still running)
echo "🔍 Cleaning up ports..."
lsof -ti:8080 | xargs kill -9 2>/dev/null  # Backend
lsof -ti:8081 | xargs kill -9 2>/dev/null  # Frontend
lsof -ti:5432 | xargs kill -9 2>/dev/null  # PostgreSQL (if not in Docker)
lsof -ti:5050 | xargs kill -9 2>/dev/null  # pgAdmin (if not in Docker)
echo "✅ Ports cleared"
echo ""

echo "✨ All services stopped!"
echo ""
echo "Note: Docker containers are preserved (not removed),"
echo "      so pgAdmin server configurations will persist."
echo ""
echo "      If you started services in separate terminal windows,"
echo "      those windows may still be open but processes are stopped."

