#!/bin/sh
# Entrypoint for standalone image. Usage: migrate | start | (default: migrate then start)
set -e
export MIGRATIONS_FOLDER="${MIGRATIONS_FOLDER:-/app/migrations}"

case "${1:-}" in
  migrate)
    if [ -n "$POSTGRES_URL" ]; then
      exec /app/kan-migrate
    else
      echo "POSTGRES_URL not set, skipping migrations."
    fi
    ;;
  start)
    exec node /app/standalone/apps/web/server.js
    ;;
  *)
    if [ -n "$POSTGRES_URL" ]; then
      /app/kan-migrate || exit $?
    fi
    exec node /app/standalone/apps/web/server.js
    ;;
esac
