# DreamQuest standardization ? Activus

Earlier standardization findings and implementation history are in [dreamquest-standardization-audit.md](dreamquest-standardization-audit.md).

## Phase 3B.3 security remediation ? 2026-10-22

Initial production audit: 0 vulnerabilities. Initial full audit: 6 moderate affected entries. All findings were freshly confirmed; historical reports were not treated as current audit evidence. Working tree was clean initially.

### Changes and application-specific compatibility

Root exact Vitest pin 5.0.0 ? 5.0.5; matching @vitest/mocker and @vitest/spy 5.0.0 ? 5.0.5 in the lockfile. Required Vitest-support dependencies refreshed within its dependency graph. All runtime package records and Drizzle versions remained unchanged.

The root Vitest 5.0.0 ? @vitest/mocker 5.0.0 path reported GHSA-qxg6-89mg-rqv8 and GHSA-xp26-3454-mjgp. npm recommended the compatible 5.0.5 patch. After changing the exact root pin, npm install --ignore-scripts updated only this tooling graph; final full audit no longer reports Vitest or mocker. The full count fell from 6 to 4 moderate affected entries. No forced audit fix was used.

API config uses PostgreSQL schema ./src/db/schema.ts and root ../../drizzle, strict=true, without database credentials. Eight existing snapshot files were inspected by filename; history and SQL were preserved. Generation uses drizzle-kit generate; application uses the existing tsx script and node-postgres migrator. Neither was executed.

Compiler/build/test ownership was preserved: Activus uses ES2023 strict checking, compiled contracts, root TypeScript/Vitest and web jsdom; Penga uses ES2022 NodeNext project references, compiled shared packages and node:test/happy-dom; Healthz uses ES2023 NodeNext API checking, Express, separate web/API Vitest and separate browser tests. No shared configuration was imposed.

### Shared Drizzle Kit investigation

All three repositories retain Drizzle ORM 0.45.2 and the chain Drizzle Kit ? @esbuild-kit/esm-loader 2.6.5 ? @esbuild-kit/core-utils 3.3.2 ? nested esbuild 0.18.20. The separate Drizzle Kit esbuild 0.25.12 does not replace that nested copy. Each full audit reports four moderate affected package entries (esbuild and three propagated loader/tooling parents) for **one unique advisory**, [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99). Do not count this as four distinct advisories or multiply it across repositories in a shared summary.

Registry metadata checked on 2026-10-22 identifies 0.31.11 as latest stable. Both 0.31.10 and 0.31.11 still declare @esbuild-kit/esm-loader ^2.5.5, so a stable patch does not eliminate this chain. The [0.31.11 release notes](https://github.com/drizzle-team/drizzle-orm/releases/tag/drizzle-kit%400.31.11) describe migration-skip warnings, not this security fix. Penga was not upgraded merely for version equality.

The beta tag 1.0.0-beta.22 uses jiti instead of the legacy loader, but that alone establishes neither ORM nor migration compatibility. The rc tag 1.0.0-rc.5 declares drizzle-orm >=1.0.0-rc.5, incompatible with the retained 0.45.2. Its [release notes](https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5) include breaking ORM changes and incremental/diff snapshot changes. Adopting that lane needs a separate coordinated ORM/migration evaluation, not an audit-only update. No prerelease was installed.

npm proposes drizzle-kit 0.18.1 through a forced downgrade; this predates the current configuration/migration workflow and has no established compatibility basis here. It was rejected. A modern esbuild override into the legacy loader, loader replacement by alias and broad overrides were also rejected because safe compatibility was not demonstrated. No existing root overrides were found, and none were introduced. **No safe Drizzle Kit remediation was established; its dependencies remain unchanged.**

### Residual exposure and mitigation

The advisory concerns esbuild's development-server serve feature accepting cross-origin requests and exposing served files to malicious websites. The inspected legacy core-utils implementation calls esbuild transform/transformSync; no serve call was found there. Ordinary offline migration-history checks are not evidence of a vulnerable HTTP server, but dependency presence remains flagged and absence of every possible execution path was not proven. Production audits are clean and Kit/loader belong to development tooling.

Until a compatible upstream fix is validated, avoid running the vulnerable esbuild serve feature; use short-lived offline CLI checks in an isolated build environment and retain dev-dependency pruning for production. Loopback binding alone does not prevent a malicious page in the same browser from reaching a local server. Do not expose Drizzle Studio or development tooling to untrusted users. These are documented operating mitigations, not a package fix or a claim of zero residual risk. No server, migration, seed or database integration suite was executed for this work.

### Verification and final audit

Both baseline and post-patch check passed: typechecks, zero-warning lint, API 373 tests and web 174 tests (547 total, 35 files). Build and format:check passed before and after. Existing npm run db:check passed offline before and after. Database integration tests are explicitly excluded from the ordinary API suite; browser/DB suites were not run.

Final production audit: **0 vulnerabilities**. Final full audit: **4 moderate affected package entries**, all propagated from the single legacy esbuild advisory. No high/critical findings remain reported. The two mocker advisories were resolved by final audit verification. Tests/builds executed under Node 24; no clean Linux installation or database compatibility test was performed.

Seven exact Linux x64 optional requirements matched, including Rolldown 1.2.15 GNU/musl bindings, lightningcss 1.33.0 GNU/musl, and esbuild 0.18.20/0.25.12/0.28.2. Vite remains 8.3.5. All checked records retain optional=true and matching linux/x64 metadata. These are lockfile checks, not proof of a successful Linux installation. Migration history/configuration and existing runtime package records remain unchanged. No application source or deployment script was modified.

### Remaining manual verification

Run a clean dev-inclusive install/build on target Linux Node 24 with optional dependencies enabled, then verify compiled startup after production pruning, workspace links/artifacts, static assets and service environment/cwd. Retain the application-specific database driver and migration procedure. Verify backup/restore and migration compatibility only in a separately authorized disposable environment; no migrations were run here. Track a stable upstream loader fix; evaluate any 1.0 ORM/Kit migration independently rather than forcing an override or downgrade. No commits, pushes or deployments were performed.
