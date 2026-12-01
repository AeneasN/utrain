# Trainer App

[![CI](https://github.com/AeneasN/utrain/actions/workflows/ci.yml/badge.svg)](https://github.com/AeneasN/utrain/actions/workflows/ci.yml)

A full-stack fitness training application with Spring Boot backend and React Native + Expo frontend.

## Project Structure

```
trainer-app/
├── backend/          # Spring Boot API
├── frontend/         # React Native + Expo + Tamagui
├── docker-compose.yml # PostgreSQL + pgAdmin
└── start-dev.sh      # Start all services
└── stop-dev.sh       # Stop all services
```

## Setup (first time)

```bash
cp .env.example .env
# then edit .env: choose passwords and set JWT_SECRET, e.g. from: openssl rand -base64 48
```

`.env` is git-ignored; never commit it.

## Quick Start

### Start Everything
```bash
./start-dev.sh
```

### Stop Everything
```bash
./stop-dev.sh
```

## Manual Start (3 Terminals)

### Terminal 1: Docker
```bash
docker-compose up
```

### Terminal 2: Backend
```bash
cd backend
./gradlew bootRun
```

### Terminal 3: Frontend
```bash
cd frontend
npm run web
```

## Access Points

- **Frontend**: http://localhost:8081
- **Backend API**: http://localhost:8080/api
- **Swagger UI**: http://localhost:8080/swagger-ui/index.html
- **pgAdmin**: http://localhost:5050
  - Login: `PGADMIN_DEFAULT_EMAIL` / `PGADMIN_DEFAULT_PASSWORD` from your `.env`

## Authentication

The app uses JWT-based authentication:

1. **Register**: `POST /api/auth/register`
2. **Login**: `POST /api/auth/login`
3. **Use Token**: Include `Authorization: Bearer <token>` header in requests

All endpoints (except auth) require authentication.

## Tech Stack

### Backend
- Spring Boot 3.5.5
- PostgreSQL
- JWT Authentication
- Flyway Migrations
- Swagger/OpenAPI

### Frontend
- React Native + Expo
- Tamagui UI
- TypeScript

## Documentation

- **QUICK-REFERENCE.md** - All commands and quick tips
- **DEV-GUIDE.md** - Detailed development instructions


## Testing

```bash
cd backend
./gradlew test    # run all tests + generate coverage report
./gradlew check   # tests + enforce coverage threshold (service layer >= 80% lines)
open build/reports/jacoco/test/html/index.html   # coverage report
```

- **Unit tests** (`service/`, `util/`): Mockito, no Spring context. Cover program/session
  business rules, ownership checks, today's-plan rotation, CSV import, JWT and password handling.
- **Web-layer tests** (`controller/`): `@WebMvcTest` with the real security filter chain;
  check auth, validation, and error-to-status mapping.
- **Integration tests** (`integration/`): boot the full app against PostgreSQL 14 in
  Testcontainers, run all Flyway migrations, and drive end-to-end user journeys over HTTP.
  These need Docker and are skipped automatically when it isn't running.

CI (`.github/workflows/ci.yml`) runs `./gradlew check` and a frontend type-check on every
push and pull request, posts a coverage table to the run summary, and uploads the HTML reports.
