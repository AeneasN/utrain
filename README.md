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

## Workout summary Lambda: deployment and alerting (Terraform)

> **Status:** deployed and the alarm proven end to end, reading bundled sample data
> (`data_source = "sample"`). Real data needs a database AWS can reach: the local Docker
> Postgres isn't.

`lambdas/workout_summary/` is a Python Lambda that builds yesterday's workout summaries.
`infra/terraform/` defines everything it needs in AWS:

| Resource | Purpose |
|---|---|
| IAM role + `AWSLambdaBasicExecutionRole` | Identity the Lambda runs as; may only write its own logs |
| Lambda function (Python 3.12) | Runs `handler.lambda_handler` from the zip built by `build.sh` |
| CloudWatch log group (14-day retention) | Where the Lambda's JSON logs go |
| EventBridge rule (`cron(0 6 * * ? *)`, UTC) + permission | Invokes the Lambda daily. **Disabled by default** (`schedule_enabled`) |
| SNS topic + email subscription | Delivers alarm notifications to `alarm_email` |
| CloudWatch alarm on `AWS/Lambda` `Errors` | Fires when Sum of Errors ≥ 1 over 5 minutes, and emails again on recovery |

### First deploy

```bash
brew install awscli terraform
aws login --profile utrain --region us-east-2   # browser sign-in; short-lived credentials, no access key
export AWS_PROFILE=utrain                       # Terraform and the commands below use this profile

./lambdas/workout_summary/build.sh     # -> lambdas/workout_summary/dist/workout_summary.zip

cd infra/terraform
cp terraform.tfvars.example terraform.tfvars   # fill in email, region (+ DB settings) (git-ignored)
terraform init
terraform plan                         # read it: everything should be "to add"
terraform apply
```

`aws login` credentials expire after a while; when commands start failing with an expired-token
error, run `aws login --profile utrain` again. (An IAM user's access key via `aws configure`
also works, but it is a long-lived secret on disk.)

**Region:** set `aws_region` in `terraform.tfvars` to a Region your account may use. Accounts
from AWS's newer project-based sign-up can be limited to certain Regions by a service control
policy: then `terraform apply` fails with "explicit deny in a service control policy". To check a
Region before deploying, create and delete something small there, e.g.
`aws sns delete-topic --topic-arn "$(aws sns create-topic --name test --region <region> --query TopicArn --output text)" --region <region>`.

Then click **Confirm subscription** in the email from AWS Notifications. Until you do,
the alarm fires but nobody is notified.

Run `build.sh` again after changing the Lambda's code. `terraform plan` then shows only the
function being updated. A plan that shows no changes means AWS matches the code.

### Proving the alarm works

```bash
terraform apply -var force_fail=true   # sets FORCE_FAIL=true on the Lambda
aws lambda invoke --function-name utrain-workout-summary /dev/stdout
# -> "FunctionError": "Unhandled". Within ~5 minutes the alarm goes to ALARM and the email arrives.
terraform apply                        # back to force_fail=false; an "OK" email follows
```

To find the failure: CloudWatch → Logs Insights → `/aws/lambda/utrain-workout-summary`:

```
fields @timestamp, error | filter event = "summary_failed" | sort @timestamp desc
```

To check a normal run, invoke with a date the sample data covers (it has 2026-11-25 to
2026-12-02; the default "yesterday" usually returns empty lists):

```bash
aws lambda invoke --function-name utrain-workout-summary \
  --cli-binary-format raw-in-base64-out --payload '{"date": "2026-12-02"}' /dev/stdout
```

To tear everything down: `terraform destroy`.

### Known gaps / next steps

- **Database reachability:** point `db_host` at a database AWS can reach (e.g. RDS) before
  enabling the schedule, or every daily run fails and alarms.
- **Secrets:** the DB password is a plain Lambda environment variable and sits in local
  Terraform state. A later step is moving it to SSM Parameter Store / Secrets Manager.
- **State:** stored locally in `infra/terraform/terraform.tfstate`. Move it to an S3 backend
  before anyone else runs Terraform against the same account.

CI runs `terraform fmt -check` and `terraform validate` on every push (no AWS credentials needed).
