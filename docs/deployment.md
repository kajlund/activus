# DreamQuest deployment

Evidence inspected on 2026-10-21: `../../deploy.ps1`, the `Activus` entry in `../../deploy.apps.json`, repository manifests, API environment/startup/static-serving/migration code and `.doc/technical-architecture.md`. The external files were read only. No deployment or migration was executed.

## Existing workflow

The shared PowerShell deployment entry point selects `Activus`. Its configuration specifies remote directory `/srv/storage/apps/activus`, systemd service `activus`, health URL `http://127.0.0.1:5009/health`, environment file `/etc/activus/activus.env`, and build script `build`. The SSH target in the script is `luka@dreamquest`.

The script archives the local working tree (not just tracked Git files), excluding dependency trees, Git metadata, environment files, logs and TypeScript build metadata. It uploads to `/srv/storage/apps/activus.staging`, extracts there and links staging `.env` to the external environment file. It then runs root `npm ci`, `npm run build`, and `npm prune --omit=dev` before stopping the service, retaining the previous directory as `/srv/storage/apps/activus.previous`, activating staging and starting the service. Failed service startup or the subsequent health request triggers directory rollback. It does not run tests or migrations. Rollback does not roll back database changes.

Important existing behavior: `.gitignore` does not govern this archive. Private `data/` and `.artifacts/` are not excluded by the inspected script and can be included in uploads. Review the deployment payload before using the existing workflow; confirm the intended treatment of local private data with its maintainer. This task does not change that script.

## Build and runtime layout

Use Node 24 LTS for the current baseline. For a manual build or CI build, install from the root lockfile with `npm ci --include=dev`, then `npm run build`. The existing external script uses plain `npm ci`, so confirm its shell has not configured production/dev omission; compilers and bundlers must be available during the build. Do not replace the working deployment flow with a new one based on this documentation.

Root npm installation establishes workspace links. Root build compiles `packages/contracts/dist` first, API source into `apps/api/dist`, then bundles the web client into `apps/web/dist`. Contracts exports compiled JavaScript and declarations; it is a runtime dependency of both apps. Preserve workspace manifests, the contracts directory and its built output, runtime node_modules and workspace links when activating a release. Do not copy API output alone. Runtime dependencies stay in dependencies; build/test tools are removed by the existing prune step after compilation.

Root `npm start` delegates to API `node dist/server.js`. The equivalent repository-root executable target is `node apps/api/dist/server.js`. The compiled API serves `apps/web/dist` by default, with SPA fallback for client routes; optional `STATIC_DIR` overrides it. Missing static output does not prevent API startup, so check a UI/deep link as well as health when verifying a release.

## Environment and systemd

The API loads root `.env` relative to its module, independent of cwd, and existing process variables take precedence. The deployment symlink keeps credentials outside release directories. Required production configuration includes a valid `DATABASE_URL`, `NODE_ENV=production`, the intended `WEB_ORIGIN`, and a port matching the configured health URL (`5009`). `LOG_LEVEL` defaults to info. See `.env.example` for safe development examples; never copy its development origin/environment blindly into production. Prefer an absolute `STATIC_DIR` if overriding it.

The actual systemd unit was not available locally and was not inspected remotely. Confirm its WorkingDirectory, ExecStart, user, environment loading, Node executable/version, restart policy and permissions against the existing compiled layout. The script's service name is evidence; its actual unit contents and current server environment remain unverified.

The API checks database connectivity before listening and shuts down on SIGINT/SIGTERM. `GET /health` returns `{"status":"ok"}` as process health, not ongoing database readiness. The deployment script waits three seconds, then makes one curl request with a ten-second maximum. Confirm public reverse-proxy routing and UI/static availability separately.

## Explicit migrations

Startup and the shared deployment script never migrate. Preserve committed `drizzle/` SQL, journal and snapshots. Apply approved migrations only as a separate operator-controlled step with the existing backup procedure.

Root `npm run db:migrate` builds contracts and invokes tsx, so it requires development tooling and is unsuitable after production pruning. API build also emits `apps/api/dist/db/migrate.js`; that module resolves root `drizzle/` and root `.env` relative to its compiled location. A compiled invocation is supported by the inspected code, but the actual operator procedure must be confirmed before production use. No migration invocation was tested here. Do not infer migration timing, backup guarantees or compatibility with directory rollback from the deployment script.

## Outstanding confirmation

- Actual systemd unit and deployed Node runtime; no live server checks were performed.
- Build shell devDependency installation settings and retained workspace links/contracts after pruning.
- Private-data/artifact archive policy; local ignore rules protect Git staging only.
- Approved migration command, timing, backups and restore procedure.
- Public origin, proxy configuration, static assets and deep-link verification.
