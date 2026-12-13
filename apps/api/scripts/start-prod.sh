#!/usr/bin/env sh
set -eu

TSX="./apps/api/node_modules/.bin/tsx"

echo "Running database migrations..."
"$TSX" apps/api/src/scripts/migrate.ts up

if [ -n "${ADMIN_EMAIL:-}" ] && [ -n "${ADMIN_PASSWORD:-}" ]; then
  echo "Ensuring admin user exists..."
  "$TSX" apps/api/src/scripts/seed-admin.ts
fi

if [ "${SEED_DEMO:-false}" = "true" ]; then
  echo "Ensuring demo data exists..."
  "$TSX" apps/api/src/scripts/seed-demo.ts
fi

echo "Starting API server..."
exec node apps/api/dist/server.js
