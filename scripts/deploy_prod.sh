#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PROJECT_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)

cd "$PROJECT_DIR"

if [ ! -f .env ]; then
  echo ".env is required for production deployment" >&2
  exit 1
fi

set -a
. "$PROJECT_DIR/.env"
set +a

PROJECT_NAME=${COMPOSE_PROJECT_NAME:-labscience_demo}
APP_URL=${APP_URL:-http://127.0.0.1:${FRONTEND_PORT:-8082}}
LOGIN_URL="${APP_URL%/}/api/auth/login/"
LOGIN_IDENTIFIER=${DEMO_USER_LOGIN:-${DEMO_USER_EMAIL:-}}

if [ -z "${DEMO_USER_PASSWORD:-}" ] || [ -z "$LOGIN_IDENTIFIER" ]; then
  echo "DEMO_USER_LOGIN/DEMO_USER_EMAIL and DEMO_USER_PASSWORD must be defined in .env" >&2
  exit 1
fi

docker compose -p "$PROJECT_NAME" config >/dev/null
docker compose -p "$PROJECT_NAME" up -d --build --remove-orphans

attempt=1
max_attempts=30

until curl -fsS "${APP_URL%/}/" >/dev/null; do
  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "Frontend health check failed for $APP_URL" >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 2
done

attempt=1
until curl -fsS "${APP_URL%/}/api/schema/" >/dev/null; do
  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "API schema health check failed for ${APP_URL%/}/api/schema/" >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 2
done

attempt=1
while :; do
  status_code=$(
    curl -sS -o /tmp/labscience-login-response.json -w "%{http_code}" \
      -X POST "$LOGIN_URL" \
      -H "Content-Type: application/json" \
      --data "{\"login\":\"$LOGIN_IDENTIFIER\",\"password\":\"$DEMO_USER_PASSWORD\"}"
  )

  if [ "$status_code" = "200" ]; then
    break
  fi

  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "Demo login smoke check failed with status $status_code" >&2
    cat /tmp/labscience-login-response.json >&2
    exit 1
  fi

  attempt=$((attempt + 1))
  sleep 2
done

docker compose -p "$PROJECT_NAME" exec -T backend python manage.py check

echo "Production deploy checks passed for $APP_URL"
