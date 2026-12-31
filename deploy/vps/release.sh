#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! ${1:-} =~ ^[a-f0-9]{40}$ || ( -n ${2:-} && ${2:-} != --check ) || $# -gt 2 ]]; then
  echo "Usage: bash release.sh <40-character image SHA> [--check]" >&2
  exit 1
fi
export IMAGE_TAG=$1
docker compose config --quiet
docker compose pull server redis caddy

# Use the same connection and pg driver as the API. Never print the URL.
docker compose run --rm --no-deps --entrypoint node server -e '
  const { Pool } = require("pg");
  async function check() {
    const url = new URL(process.env.DATABASE_URL);
    if (!url.hostname.endsWith(".neon.tech") || url.hostname.includes("-pooler") ||
        url.searchParams.get("sslmode") !== "verify-full") {
      console.error("Use a direct Neon DATABASE_URL with sslmode=verify-full");
      process.exit(1);
    }
    const frontend = new URL(process.env.FRONTEND_URL);
    if (frontend.protocol !== "https:" || frontend.origin !== process.env.FRONTEND_URL) {
      console.error("FRONTEND_URL must be an HTTPS origin without a trailing slash");
      process.exit(1);
    }
    const pool = new Pool({ connectionString: url.href, connectionTimeoutMillis: 15000 });
    try {
      await pool.query("SELECT 1 FROM public.users LIMIT 1");
      console.log("Neon connection and users table verified");
    } finally {
      await pool.end();
    }
  }
  check().catch(() => {
    console.error("Preflight failed. Check the URLs, database access and restored users table.");
    process.exitCode = 1;
  });
'

if [[ ${2:-} == --check ]]; then
  exit 0
fi
docker compose up -d --wait --wait-timeout 300
