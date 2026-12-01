# 🚀 Quick Reference Commands

## Start/Stop Services

### Start Everything (Automated)
```bash
./start-dev.sh
```
Starts Docker, Backend, and Frontend in separate terminals.

### Stop Everything (Automated)
```bash
./stop-dev.sh
```
Stops all Docker containers, backend, frontend, and clears ports.

---

## Docker Commands

### Start Docker Services
```bash
docker-compose up
```
Starts PostgreSQL and pgAdmin containers.

### Start Docker (Background)
```bash
docker-compose up -d
```
Runs Docker in detached mode (background).

### Stop Docker Services
```bash
docker-compose down
```
Stops and removes containers.

### View Docker Status
```bash
docker-compose ps
```
Shows running containers.

### View Docker Logs
```bash
docker-compose logs
```
View all logs, or:
```bash
docker-compose logs postgres    # PostgreSQL logs
docker-compose logs pgadmin     # pgAdmin logs
```

### Restart Docker
```bash
docker-compose restart
```

---

## Backend Commands

### Start Backend
```bash
cd backend
./gradlew bootRun
```
Starts Spring Boot application on port 8080.

### Build Backend
```bash
cd backend
./gradlew build
```
Compiles and builds the project.

### Clean Build
```bash
cd backend
./gradlew clean build
```
Cleans previous build and rebuilds.

### Run Tests
```bash
cd backend
./gradlew test
```

### Check Dependencies
```bash
cd backend
./gradlew dependencies
```

### Stop Backend
Press `Ctrl+C` in the terminal, or use `./stop-dev.sh`

---

## Frontend Commands

### Start Frontend (Web)
```bash
cd frontend
npm run web
```
Starts Expo web server (usually on port 8081).

### Start Frontend (Dev Server)
```bash
cd frontend
npm start
```
Starts Expo dev server, then press:
- `w` - Open web
- `i` - Open iOS simulator
- `a` - Open Android emulator

### Install Dependencies
```bash
cd frontend
npm install
```

### Build Frontend
```bash
cd frontend
npm run build
```

### Clear Cache
```bash
cd frontend
npm start -- --clear
```

### Stop Frontend
Press `Ctrl+C` in the terminal, or use `./stop-dev.sh`

---

## Database Commands

### Connect to PostgreSQL (via Docker)
```bash
docker exec -it trainer-app-postgres psql -U utrain_user -d trainer_app
```

### Run SQL File
```bash
docker exec -i trainer-app-postgres psql -U utrain_user -d trainer_app < file.sql
```

### Backup Database
```bash
docker exec trainer-app-postgres pg_dump -U utrain_user trainer_app > backup.sql
```

### Restore Database
```bash
docker exec -i trainer-app-postgres psql -U utrain_user -d trainer_app < backup.sql
```

---

## Port Management

### Check What's Using a Port
```bash
lsof -i :8080    # Check backend port
lsof -i :8081    # Check frontend port
lsof -i :5432    # Check PostgreSQL port
lsof -i :5050    # Check pgAdmin port
```

### Kill Process on Port
```bash
lsof -ti :8080 | xargs kill -9    # Kill backend
lsof -ti :8081 | xargs kill -9    # Kill frontend
```

---

## API Testing

### Test with cURL

**Register User:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","role":"CLIENT","password":"ExamplePassw0rd!"}'
```

**Login:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"ExamplePassw0rd!"}'
```

**Get Programs (with token):**
```bash
curl -X GET http://localhost:8080/api/programs \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Access URLs

### Frontend
- **Web App**: http://localhost:8081

### Backend
- **API Base**: http://localhost:8080/api
- **Swagger UI**: http://localhost:8080/swagger-ui/index.html
- **API Docs**: http://localhost:8080/v3/api-docs

### Database Tools
- **pgAdmin**: http://localhost:5050
  - Login: `PGADMIN_DEFAULT_EMAIL` / `PGADMIN_DEFAULT_PASSWORD` from your `.env`
- **PostgreSQL**: `localhost:5432`
  - Database / user / password: `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` from your `.env`

---

## Common Workflows

### Full Restart (Everything)
```bash
./stop-dev.sh
./start-dev.sh
```

### Restart Just Backend
```bash
# In backend terminal: Ctrl+C
cd backend
./gradlew bootRun
```

### Restart Just Frontend
```bash
# In frontend terminal: Ctrl+C
cd frontend
npm run web
```

### Check if Services Are Running
```bash
# Check Docker
docker-compose ps

# Check Backend
curl http://localhost:8080/api/test

# Check Frontend
curl http://localhost:8081
```

---

## Troubleshooting Commands

### Clear All Ports
```bash
lsof -ti:8080 | xargs kill -9
lsof -ti:8081 | xargs kill -9
lsof -ti:5432 | xargs kill -9
lsof -ti:5050 | xargs kill -9
```

### Reset Docker (Wipes Data!)
```bash
docker-compose down -v    # Removes volumes (deletes database!)
docker-compose up
```

### Rebuild Backend
```bash
cd backend
./gradlew clean build
./gradlew bootRun
```

### Reinstall Frontend Dependencies
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### View Backend Logs
```bash
# If running with ./gradlew bootRun, logs appear in terminal
# Or check application.properties for log settings
```

### View Frontend Logs
```bash
# Logs appear in terminal where npm run web is running
# Or check browser console (F12)
```

---

## Git Commands (If Using Git)

### Check Status
```bash
git status
```

### Commit Changes
```bash
git add .
git commit -m "Your message"
```

### Push Changes
```bash
git push
```

---

## Environment Variables

All secrets live in a git-ignored `.env` file at the repo root. `docker-compose` loads it
automatically and the backend imports it via `spring.config.import`. Real environment
variables override it, which is how you'd configure production.

| Variable | Used by | Notes |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Postgres + backend | |
| `PGADMIN_DEFAULT_EMAIL`, `PGADMIN_DEFAULT_PASSWORD` | pgAdmin | local only |
| `JWT_SECRET` | backend | required, 32+ chars: `openssl rand -base64 48` |
| `DB_HOST`, `DB_PORT` | backend | optional, default `localhost:5432` |

---

## Quick Tips

- **Always start Docker first** - Backend needs database
- **Backend before Frontend** - Frontend needs API
- **Use Swagger UI** - Easiest way to test API endpoints
- **Check ports** - If something won't start, port might be in use
- **Use stop-dev.sh** - Clean way to stop everything

---

## Need Help?

- Check `DEV-GUIDE.md` for detailed instructions
- Check `README.md` for project overview
- Check Swagger UI for API documentation

