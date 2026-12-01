# 🚀 Development Guide

## Quick Start (3 Terminals)

### Option 1: Manual (Recommended for first time)

**Terminal 1 - Docker:**
```bash
cd /Users/aeneasnicholas/Desktop/trainer-app
docker-compose up
```

**Terminal 2 - Backend:**
```bash
cd /Users/aeneasnicholas/Desktop/trainer-app/backend
./gradlew bootRun
```

**Terminal 3 - Frontend:**
```bash
cd /Users/aeneasnicholas/Desktop/trainer-app/frontend
npm run web
```

### Option 2: Automated Script (macOS)
```bash
./start-dev.sh
```

## Access Points

Once everything is running:

- **Frontend (Web)**: http://localhost:8081 (or check terminal output)
- **Backend API**: http://localhost:8080/api
- **Swagger UI**: http://localhost:8080/swagger-ui/index.html
- **pgAdmin**: http://localhost:5050
  - Login: `PGADMIN_DEFAULT_EMAIL` / `PGADMIN_DEFAULT_PASSWORD` from your `.env`

## Startup Order

1. **Docker first** - Database needs to be running
2. **Backend second** - API needs database
3. **Frontend last** - Frontend needs API

## Stopping

**Manual:**
- Press `Ctrl+C` in each terminal
- Run `docker-compose down` in project root

**Automated:**
```bash
./stop-dev.sh
```

## Troubleshooting

### Port already in use?
- Check what's using the port: `lsof -i :8080` (or :8081, :5432, etc.)
- Kill the process or change ports in config files

### Backend won't start?
- Make sure Docker is running: `docker ps`
- Check PostgreSQL is healthy: `docker-compose ps`

### Frontend can't connect to backend?
- Verify backend is running: http://localhost:8080/api
- Check browser console for CORS errors
- Make sure API_BASE_URL in `frontend/src/lib/api.ts` is correct

## Development Tips

- **Hot Reload**: Both frontend and backend support hot reload
- **Database Changes**: Flyway migrations run automatically on backend startup
- **API Testing**: Use Swagger UI for quick API testing
- **Database Viewing**: Use pgAdmin to inspect database schema

