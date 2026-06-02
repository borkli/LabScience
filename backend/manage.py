#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys
from pathlib import Path


def load_local_env():
    env_file = Path(__file__).resolve().parent / ".env.local"
    if not env_file.exists():
        return

    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def apply_runserver_env_defaults():
    if len(sys.argv) < 2 or sys.argv[1] != "runserver":
        return

    runserver_args = sys.argv[2:]
    if any(arg in {"-h", "--help"} for arg in runserver_args):
        return

    has_addrport = any(not arg.startswith("-") for arg in runserver_args)
    if has_addrport:
        return

    host = os.environ.get("BACKEND_HOST", "127.0.0.1")
    port = os.environ.get("BACKEND_PORT", "8000")
    sys.argv.append(f"{host}:{port}")


def main():
    """Run administrative tasks."""
    load_local_env()
    apply_runserver_env_defaults()
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()
