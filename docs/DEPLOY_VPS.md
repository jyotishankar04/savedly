# Savedly API on a VPS with Neon

Vercel serves the web app. The VPS runs the hosted API, BullMQ workers, Redis and Caddy. Neon holds PostgreSQL data. Keep the production R2 bucket and vector index. The first cutover uses the **currently running image SHA**. Release newer migrations separately.

## Prepare the VPS

Use a Linux amd64 VPS with Docker Engine, Compose v2, Bash and SSH. Allow inbound TCP 80 and 443 for Caddy and restrict SSH to trusted clients. Allow outbound HTTPS, PostgreSQL and the configured mail service. Keep the API and Redis ports private.

1. Check Vercel's production `NEXT_PUBLIC_API_URL`, the public DNS records, the current API's `SERVER_URL` and the extension's `VITE_SERVER_ORIGIN`. The old AWS config uses `api.savedly.app`. Preserve the actual live hostname if it shares the web app's site. With `https://savedly.app`, use `https://api.savedly.app` for the API so the browser sends SameSite=Lax cookies. A separate `.tech` domain can break login.
2. Record the running image tag and AWS DNS values. Lower the DNS TTL ahead of the move. Check that the SHA exists under `ghcr.io/jyotishankar04/savedly-server`. If the package is private, authenticate the VPS deploy account to GHCR with read access.
3. Create `/opt/savedly` owned by the deploy account. Copy `deploy/vps/docker-compose.yml`, `Caddyfile` and `release.sh` there. Set `API_HOST=api.savedly.app` in `/opt/savedly/.env`, substituting the chosen hostname. Use the hostname alone.
4. Copy the **active** server environment securely to `/opt/savedly/.env.prod` with mode `0600`. Keep the existing JWT, vault, share, calendar and encryption keys, OAuth clients, mail, billing, R2 and vector settings. Set `FRONTEND_URL=https://savedly.app` to the exact Vercel production origin without a trailing slash. Compose sets `SERVER_URL` from `API_HOST` and points Redis at the local service.
5. Create a fresh Neon database in a region near the VPS. Use a compatible PostgreSQL version no older than the source and supported by the image's PostgreSQL 18 backup tools. Check that Neon supports the source extensions, including `vector` and `pg_trgm` if installed. Set `DATABASE_URL` in the VPS file to the **direct** Neon URL, with `sslmode=verify-full` and any other required Neon parameters. Use a role that can restore the schema and apply migrations. The API already pools connections with node-postgres. The same URL serves migrations, LangGraph and pg_dump.

## Rehearse the database transfer

Use PostgreSQL 18 client tools on a trusted machine with access to both databases. Use a disposable Neon target for rehearsal and a fresh empty target for the final transfer. Use direct endpoints for both. See [Neon's migration guide](https://neon.com/docs/import/migrate-from-postgres).

Create a private libpq service file outside the repository, mode `0600`. Use the source provider's TLS settings and CA as required. Fill in the real credentials locally.

```ini
[source]
host=source.example.com
port=5432
dbname=savedly
user=source_user
password=SOURCE_PASSWORD
sslmode=verify-full
sslrootcert=system

[neon]
host=ep-example.region.aws.neon.tech
port=5432
dbname=neondb
user=neondb_owner
password=NEON_PASSWORD
sslmode=verify-full
sslrootcert=system
```

Run from the checkout with an existing private backup directory. The script checks the empty target, takes a full custom dump including migration history and checkpoints, restores in one transaction and compares four table counts. A live rehearsal can report changes during the dump. Investigate errors and repeat on a fresh target. Protect the dump as production data.

```bash
export PGSERVICEFILE="$HOME/private/savedly.pg_service.conf"
bash deploy/vps/migrate.sh "$HOME/private/backups"
```

On the VPS, set `SHA` to the running image's full 40-character commit SHA. For the rehearsal, point `.env.prod` at the rehearsal database and run the read-only check. It pulls the images and tests the direct connection and restored users table without launching workers.

```bash
cd /opt/savedly
bash release.sh "$SHA" --check
```

## Cut over

1. Pause writes and incoming webhooks for the maintenance window. Drain active jobs, then stop the AWS API and workers with `docker compose stop server` in the old stack. Keep the old database and Redis volume available for recovery.
2. Preserve queued and delayed jobs. For the AWS Compose stack, stop Redis after the workers exit. Copy the **entire** stopped Redis data directory, including the append-only files, to a private staging directory. Transfer it over SSH and restore it into a fresh VPS Redis volume before starting Redis. Use the same Redis version on both hosts. On AWS, with a private working directory and `umask 077`:

   ```bash
   docker compose stop redis
   docker compose cp redis:/data/. ./redis-data
   ```

   On the VPS, place the transferred directory under `/opt/savedly`. With `SHA` set as above, populate the empty volume and set ownership for the Redis image.

   ```bash
   export IMAGE_TAG="$SHA"
   docker compose run --rm --no-deps --user root -v "$PWD/redis-data:/snapshot:ro" redis \
     sh -ec 'test -z "$(ls -A /data)" && cp -a /snapshot/. /data/ && chown -R redis:redis /data'
   ```

3. Update the service file and VPS `DATABASE_URL` for the final, empty Neon database. Repeat the full transfer with writers stopped. Confirm counts, then run `bash release.sh "$SHA" --check` on the VPS.
4. Run `bash release.sh "$SHA"` in `/opt/savedly`. The server applies pending migrations and seeds core data before starting. Compose waits for Redis and the API readiness endpoint. Once workers start, treat Neon and VPS Redis as authoritative.
5. Point the API DNS records to the VPS. Remove stale AAAA records if the VPS has no IPv6. Caddy needs public access on 80 and 443 to issue TLS. For a proxied domain, verify the origin certificate and proxy settings before restoring traffic.
6. Check the live endpoint, then test sign-in from Vercel, a saved item, a file download, search and a background job. Resume webhooks and confirm billing events arrive.

   ```bash
   curl -fsS "https://api.savedly.app/api/v1/health/ready"
   IMAGE_TAG="$SHA" docker compose ps
   ```

If the public API URL changed, set `NEXT_PUBLIC_API_URL=https://api.savedly.app/api/v1` in Vercel production and redeploy the web app to apply the build-time value. Update OAuth callbacks, calendar integration, billing webhook and extension origin to match. If preserving the existing URL, DNS handles the move.

## Releases and recovery

The workflow builds from `prod-server` and publishes the SHA to GHCR. To enable automatic deployment after the cutover, set GitHub Actions secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` and `VPS_KNOWN_HOSTS`. Use a dedicated Ed25519 key and a known_hosts entry verified against the VPS console. Set repository variable `VPS_API_HOST` to the same hostname as `.env`, then set `VPS_DEPLOY_ENABLED=true`. Manual runs accept a previous SHA for a compatible image rollback.

Before the new workers start, recovery can use the old AWS stack and original DNS. After any writes or job processing on the VPS, stop writers and reconcile data and queues before moving hosts again. Prefer an image rollback against the current Neon database and Redis volume. Check schema compatibility before running an older image. Keep the source backup until the cutover is verified.
