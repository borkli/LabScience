#!/bin/sh
set -eu

python manage.py migrate --noinput
python manage.py ensure_demo_user
python manage.py collectstatic --noinput

exec "$@"
