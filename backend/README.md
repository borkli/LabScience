# LabScience Backend

Django API для статистической обработки табличных экспериментальных данных.

## Стек

- Django.
- Django REST Framework.
- PostgreSQL.
- drf-spectacular для OpenAPI/Swagger.
- Simple JWT для аутентификации.
- pandas, openpyxl, numpy, scipy, statsmodels для импорта и расчетов.

## Локальный запуск

```bash
createdb labscience
uv sync
uv run python manage.py migrate
uv run python manage.py createsuperuser
uv run python manage.py runserver
```

При запуске `runserver` без явного адреса backend использует `BACKEND_HOST` и `BACKEND_PORT` из `.env.local`.

Swagger UI:

```text
http://localhost:8000/api/docs/
```

## Auth endpoints

- `POST /api/auth/login/` - возвращает access-токен и устанавливает refresh-токен в `HttpOnly` cookie.
- `POST /api/auth/refresh/` - обновляет access-токен по refresh-cookie и ротирует refresh-токен.
- `POST /api/auth/logout/` - отзывает refresh-токен и удаляет cookie.
- `GET /api/auth/me/` - возвращает текущего пользователя.

## Env

Backend читает `.env.local` при локальной разработке. Production-настройки должны передаваться через `.env.prod` или переменные окружения сервера.

Реальные env-файлы не должны попадать в git.

Локальная строка подключения по умолчанию:

```text
postgres://borkli@localhost:5432/labscience
```

Локальные параметры dev-сервера:

```text
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
```
