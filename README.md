# LabScience

Веб-приложение для статистической обработки табличных экспериментальных данных биологических лабораторий.

Проект разделен на два независимых приложения:

```text
backend/   Django + DRF + PostgreSQL
frontend/  React + TypeScript + Vite + Ant Design
```

## Локальный запуск

### Быстрый запуск через Docker

Docker-контур поднимает все компоненты приложения:

- `db` - PostgreSQL 18 с демонстрационными данными из `docker/postgres/init/`;
- `backend` - Django API под Gunicorn;
- `frontend` - production-сборка Vite под nginx, который проксирует `/api/` в backend.

```bash
docker compose up -d --build
```

После запуска приложение доступно по адресу:

```text
http://localhost:8082
```

Демонстрационный пользователь:

```text
Логин: ilya.b
Пароль: researcher
```

Начиная с текущей версии backend при каждом запуске контейнера выполняет idempotent-команду `ensure_demo_user`. Она повторно выставляет demo-логин и пароль из root `.env`, поэтому demo-аккаунт больше не зависит только от первого создания PostgreSQL volume.

Для полного пересоздания контейнерной базы с исходными демо-данными:

```bash
docker compose down -v
docker compose up -d --build
```

Если на машине занят порт `8082`, можно переопределить его:

```bash
FRONTEND_PORT=8090 docker compose up -d --build
```

Для Docker Desktop рекомендуется выделить не менее `32 GB` внутреннего диска: backend содержит scientific-зависимости `numpy`, `pandas`, `scipy` и `statsmodels`.

### 1. База данных

```bash
createdb labscience
```

Локальный PostgreSQL работает на стандартном порту `5432` под системным пользователем `borkli`.

### 2. Backend

```bash
cd backend
uv sync
uv run python manage.py migrate
uv run python manage.py createsuperuser
uv run python manage.py runserver
```

`runserver` без явного порта берет адрес из `backend/.env.local`:

```text
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
```

Swagger UI:

```text
http://localhost:8000/api/docs/
```

Auth API:

- `POST /api/auth/login/`
- `POST /api/auth/refresh/`
- `POST /api/auth/logout/`
- `GET /api/auth/me/`

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend dev-server берет адрес из `frontend/.env.local`:

```text
VITE_DEV_HOST=localhost
VITE_DEV_PORT=5173
VITE_API_BASE_URL=http://localhost:8000/api
```

Если меняется `BACKEND_PORT`, нужно обновить `VITE_API_BASE_URL`.

## Env-файлы

Реальные env-файлы не хранятся в git:

- `backend/.env.local`
- `backend/.env.prod`
- `frontend/.env.local`
- `frontend/.env.prod`
- `.env`

В репозитории хранятся только безопасные шаблоны:

- `.env.docker.example`
- `backend/.env.example`
- `backend/.env.local.example`
- `backend/.env.prod.example`
- `frontend/.env.example`
- `frontend/.env.local.example`
- `frontend/.env.prod.example`

Root `.env.docker.example` теперь также содержит параметры demo-аккаунта (`DEMO_USER_*`) и server deploy smoke-check (`APP_URL`, `COMPOSE_PROJECT_NAME`).

## Production CI/CD

GitHub Actions workflow: `.github/workflows/deploy-prod.yml`.

Поведение:

- на `push` в `main` выполняются backend и frontend проверки;
- затем код синхронизируется на `94` сервер в рабочую папку деплоя;
- на сервере запускается `scripts/deploy_prod.sh`;
- deploy считается успешным только если проходят:
  - `docker compose up -d --build --remove-orphans`;
  - `GET /`;
  - `GET /api/schema/`;
  - `POST /api/auth/login/` demo-пользователем из `.env`;
  - `python manage.py check` внутри backend-контейнера.

Ожидаемые GitHub repository variables:

- `PROD_SSH_HOST`
- `PROD_SSH_PORT`
- `PROD_SSH_USER`
- `PROD_DEPLOY_PATH`

Ожидаемый GitHub repository secret:

- `PROD_DEPLOY_SSH_KEY`

## Канонические проверки

Backend:

```bash
cd backend
uv run python manage.py check
uv run python manage.py makemigrations --check --dry-run
```

Frontend:

```bash
cd frontend
npm run build
npm run lint
```

Docker:

```bash
docker compose config
docker compose up -d --build
curl -fsS http://localhost:8082/
curl -fsS http://localhost:8082/api/schema/
```

## Проектные документы

- [Дизайн-гайд LabScience](docs/design-guide.md)
