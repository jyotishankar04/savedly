#!/usr/bin/env bash
set -euo pipefail
umask 077

# libpq reads connection details from the operator's private service file.
# Keep passwords out of command arguments and the dump outside the checkout.
if [[ -z ${PGSERVICEFILE:-} || ! -r $PGSERVICEFILE || $# != 1 || $1 != /* ]]; then
  echo "Set PGSERVICEFILE and pass an absolute path to a private backup directory." >&2
  exit 1
fi

query() {
  psql -X -qAt -v ON_ERROR_STOP=1 -d "service=$1" -c "$2"
}

source_host=$(query source '\echo :HOST')
target_host=$(query neon '\echo :HOST')
if [[ -z $source_host || $source_host == *-pooler* || $target_host != *.neon.tech || $target_host == *-pooler* ]]; then
  echo "Use direct connections for both services and a Neon host for the target." >&2
  exit 1
fi

tables="SELECT count(*) FROM pg_catalog.pg_tables
        WHERE schemaname NOT IN ('pg_catalog', 'information_schema')"
counts="SELECT (SELECT count(*) FROM public.users),
               (SELECT count(*) FROM public.collections),
               (SELECT count(*) FROM public.memories),
               (SELECT count(*) FROM public.memory_chunks)"

target_tables=$(query neon "$tables")
if [[ $target_tables != 0 ]]; then
  echo "Restore requires an empty Neon database. Use a fresh target." >&2
  exit 1
fi
source_counts=$(query source "$counts")
backup=$(mktemp "$1/savedly-XXXXXXXX.dump")
echo "Saving full database to $backup"
pg_dump --dbname=service=source --format=custom --no-owner --no-privileges --file="$backup"
pg_restore --dbname=service=neon --no-owner --no-privileges --single-transaction "$backup"

target_counts=$(query neon "$counts")
final_counts=$(query source "$counts")
if [[ $source_counts != "$target_counts" || $final_counts != "$source_counts" ]]; then
  echo "Counts changed or differ. Keep the API stopped and investigate before switching DNS." >&2
  exit 1
fi
echo "Matched users, collections, memories and memory chunks: $target_counts"
