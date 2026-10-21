# DreamQuest standardization audit — Activus

Date: 2026-10-21. Scope: read-only Phase 2B comparison; this report is the only repository change.

Reference read before comparison: `../Linksmith/docs/dreamquest-conventions.md`, implemented reference dated 2026-10-21. Sibling Linksmith manifests were also inspected to compare actual declared package versions. References below describe local repository state, not independently verified server configuration.

## 1. Executive summary

Activus already follows most useful Linksmith conventions: private npm workspaces, ESM, a committed root lockfile, compiled production startup, strict TypeScript, root ESLint/Prettier, explicit migrations, and real tests. Preserve its shared contracts package and broader client/browser coverage. There is no reason to reorganize it to match Linksmith.

Recommended next work is an honest root `check` gate, a tested Node support declaration, scoped lint globals, and current production/developer documentation. Security status remains **unknown**: NVM blocked every npm inventory command before npm executed. This is not a clean audit result. No dependencies were installed or updated, no database commands were run, and nothing was deployed.

## 2. Repository structure overview

| Location | Responsibility and observations |
| --- | --- |
| Root | Private ESM orchestration package; workspaces `packages/*`, `apps/*`; shared build/test/lint/format tools. |
| `apps/api/src` | Hono startup/application separation, environment validation, PostgreSQL/Drizzle access, feature modules, colocated service tests. |
| `apps/api/test` | API/unit tests and support; `integration/` contains separate guarded database tests. |
| `apps/web/src`, `public` | Lit client, features, routing, styles, bundled font and icon assets. |
| `apps/web/test`, `e2e` | jsdom Vitest tests and Playwright journeys respectively. |
| `packages/contracts` | Shared runtime Zod schemas and transport types; emits JS and declarations consumed by API/web. |
| `drizzle` | Eight numbered SQL migrations (`0000`–`0007`), snapshots, journal and migration notes. Keep SQL and metadata together. |
| `scripts/import` | Legacy analysis and import maintenance tooling; explicit apply modes exist and can write to the database. |
| `.doc` | Architecture, design and substantial historical implementation/verification documentation. |
| `data`, `.artifacts` | Local private exports and verification artifacts; selected data filenames and artifacts are ignored. No files tracked under these two directories in the inspected index. |
| `.vscode` | Tracked editor settings; acceptable local convention. |

All three workspaces are private ESM packages at version `0.0.0`. API owns Hono, PostgreSQL, Drizzle ORM, Pino and Zod runtime dependencies. Web owns Lit, Zod, font and icon runtime dependencies, with Vite/jsdom/Playwright/axe tooling in devDependencies. Contracts owns Zod. The same exact Zod version in consumers and contracts is not evidence of redundant installation or obsolete usage; retain declarations where directly imported.

Root owns TypeScript, Vitest, Node types, concurrently and lint/format tools; API owns tsx, Drizzle Kit and PostgreSQL types. This central tooling arrangement differs from Linksmith's workspace TypeScript/Vitest ownership but is coherent. `.npmrc` enables exact saves and strict peer dependency resolution. One root v3 lockfile is tracked; no workspace lockfiles were found. Installed `node_modules` exists but was not installed or refreshed for this audit.

## 3. npm scripts comparison

Behavior below is established by manifest/config inspection, not successful execution during this audit.

| Root command | Exists / actual behavior | Linksmith consistency |
| --- | --- | --- |
| `npm run dev` | Yes: builds contracts, then watches contracts/API/web concurrently; child exit stops siblings. API watches compiled contracts. | Same purpose; necessary extra shared-package stage. |
| `npm run build` | Yes: contracts → API compilation → web typecheck and Vite bundle. | Same production-artifact purpose; dependency order is appropriate. API build excludes tests. |
| `npm start` | Yes: delegates to API `node dist/server.js`. API serves built web when its static directory exists. | Same compiled-start convention. Requires prior builds, runtime dependencies and a reachable configured database. |
| `npm test` | Yes: builds contracts, then runs workspace tests with `--if-present`; API uses Vitest once, excluding `test/integration/**`; web runs jsdom Vitest once. | Broader real coverage than Linksmith API-only testing. Contracts has no dummy suite. Future workspaces with tests must join this orchestration; missing scripts are silently skipped. |
| `npm run lint` | Yes: `eslint . --max-warnings 0`. | Matches reference entry point and warning policy; globals differ. |
| `npm run format` | Yes: `prettier --write .`. | Matches; intentionally writes supported nonignored files. Not run. |
| `npm run format:check` | Yes: `prettier --check .`. | Matches nonwriting formatting validation. |
| `npm run typecheck` | Yes: builds contracts, then requires `typecheck` in every workspace. | Same checking intent, but writes ignored contracts output before checks. Do not describe as entirely nonwriting. |
| `npm run check` | **No.** | Missing useful reference gate: typecheck → lint → tests, stopping on failure. Add real orchestration only. |

Additional useful root scripts: `lint:fix`, `db:generate`, `db:migrate`, `db:check`, `test:db`, `test:browser`, `test:browser:edge`, `test:import`, `import:legacy`, and `audit`. Keep these functional distinctions; no aliases are needed merely for naming symmetry. `db:generate` and `db:migrate` are mutations, not audit checks. Browser commands build first and use the same preview port; documentation says to run them sequentially.

An eventual aggregate check should document the contracts build prerequisite. Matching Linksmith's strictly nonwriting check would require a separately designed shared-package validation approach; that is not necessary merely to adopt the useful gate.

## 4. TypeScript and tooling comparison

| Area | Activus | Linksmith / assessment |
| --- | --- | --- |
| Compiler | Root TypeScript `5.9.3`, shared by workspaces. | Workspace `7.0.2`. Major difference merits compatibility evaluation, not automatic upgrade. |
| Base | ES2023, strict, skipLibCheck, isolatedModules, verbatimModuleSyntax, exact optional properties, unchecked-index checks, unused checks, override/fallthrough/casing checks. | Reference ES2022/strict base is less prescriptive. Preserve Activus's useful stricter checks and target unless measured compatibility requires change. |
| API | NodeNext modules/resolution, ES2023 libraries, Node types; checks source, tests and `*.config.ts`; normal config noEmit. Build emits source only, excludes colocated tests, no source-map option. | Same Node ESM split between checking and production compilation. Lack of source maps is an optional debugging tradeoff, not a defect. |
| Browser | ESNext/Bundler; DOM libraries; `useDefineForClassFields: false`; includes source, tests, e2e and Vite/Playwright configs. | Same appropriate browser/Node distinction and Lit setting. Activus checks more files; retain coverage. Node types are available to browser source because config shares one program; optionally split only if accidental Node APIs become a problem. |
| Contracts | NodeNext; no ambient types; declaration emission; environment-independent source. | No Linksmith equivalent. Build-first exports are an intentional architectural requirement. |
| ESLint | Flat recommended JS/TS config, underscore unused exceptions, Prettier last; no type-aware lint configuration. | Shared declared versions: ESLint `10.10.0`, JS config `10.0.1`, typescript-eslint `8.69.0`, prettier config `10.1.8`, globals `14.0.0`. Activus merges Node and browser globals everywhere; Linksmith scopes them. |
| Prettier | `3.9.6`; single quotes, trailing commas, LF. Ignores builds, dependencies, lockfiles, artifacts, local data and `.doc`. | Matches core style. New `docs/` is checked while historical `.doc/` is excluded; document this distinction rather than reformat history. |
| Vitest | Root exact `5.0.0`; API default discovery includes colocated tests and `test/`, excluding integration in normal script. Separate DB config serializes files and sets timeouts. Web config in `vite.config.ts` selects jsdom and `test/**/*.test.ts`. | Linksmith declares `^5.0.5`, API tests only. Same major, different patch/range and coverage. No standalone normal API or web Vitest config is missing by mistake. |
| Browser verification | Playwright `1.63.0`, axe `4.13.0`, jsdom `29.1.1`; Chrome four viewport/theme projects, optional Edge hardening suite. | Activus-specific useful checks, not a requirement to add to Linksmith. |

The reference explicitly notes a separate compiler for its linter peer range. Activus's declared compiler major differs; actual installed peer compatibility was not validated with npm. Avoid forced deduplication or overrides just for cross-repository symmetry.

## 5. Dependency and security results

Commands attempted on 2026-10-21:

| Command | Result |
| --- | --- |
| `node --version` | Passed: `v26.12.0`. This identifies the audit shell, not the server or a tested application support baseline. |
| `npm --version` | Exit 1, NVM4306 trust enforcement; npm version unavailable. |
| `npm audit --omit=dev --json` | Exit 1 before npm execution; **production vulnerability count/severity unknown**. |
| `npm audit --json` | Exit 1 before npm execution; **full-tree and development vulnerability count/severity unknown**. |
| `npm outdated --json` | Exit 1 before npm execution; registry latest/wanted versions unknown. |

The `--json` flag was added for structured capture. NVM rejected delegated `npm-cli.js` under its `v26.12.0` installation as untrusted and suggested `nvm reshim` or a trusted reinstall. No trust settings were changed and no bypass was used. After environment repair, rerun both audits; distinguish runtime findings from development/build/test exposure using actual dependency paths, rather than simply subtracting headline totals. The reference's historical user-reported zero-vulnerability result is not current evidence for either repository.

Declared common dependencies:

| Package | Activus | Linksmith |
| --- | --- | --- |
| TypeScript | `5.9.3` | `7.0.2` |
| Node types | `22.20.1` | `24.19.1` |
| Vitest | `5.0.0` | `^5.0.5` |
| Vite | `8.2.2` | `8.3.3` |
| Hono / Node server | `4.13.7` / `2.1.1` | `4.13.13` / `2.1.3` |
| Drizzle ORM | `0.45.2` | `0.45.3` |
| pg / Pino | `8.23.0` / `10.3.1` | `8.23.1` / `10.4.0` |
| tsx | `4.23.13` | `4.23.15` |
| Lit | `3.3.3` | `3.3.3` |
| concurrently | `10.0.5` | `^10.0.5` |

The significant declared major differences are TypeScript and Node types. Other shared runtime versions remain within the same majors; these differences alone do not justify upgrades. Zod, font/icons and browser-testing dependencies reflect Activus functionality; Linksmith's Markdown packages and dotenv reflect its own needs. Runtime schemas and Lit correctly remain runtime dependencies even when bundled.

## 6. Repository hygiene findings

- Root engines declare `^22.13.0 || ^24.0.0 || >=26.0.0`; workspaces have no engines and no `.nvmrc` was found. The open-ended branch admits future and odd majors, unlike README's supported-even-release wording. It does not establish testing on any admitted runtime. Root lockfile mirrors this declaration. `.npmrc` does not enable engine-strict.
- `.env` and `.env.*` are ignored with an exception for tracked `.env.example`. The example contains placeholder database credentials and useful test-role guidance. Real local `.env` contents were not read. The API loads root `.env` independently of cwd through `process.loadEnvFile`; config validation reports field names rather than secret values. Process variables take precedence. `STATIC_DIR` is supported but absent from the example.
- A narrow private-key/access-token pattern search found no matches in the reviewed nonignored files; tracked environment/key-name inspection found the example and config/test code, not a committed live environment file. This is not comprehensive secret scanning or historical assurance.
- `node_modules`, package `dist`, coverage, logs, TypeScript metadata, Playwright output and `.artifacts` are ignored. Generated migration SQL/snapshots are intentionally tracked. Only specific filenames under `data/` are ignored, while formatting/lint exclude all data. Additional export/report names can therefore become untracked commit candidates; import docs also mention legacy JSON input names not covered by the current data ignore list.
- Reproducible installation is supported in principle by exact direct pins, npm workspaces, strict peers and the single root lockfile. No clean installation or Linux build was verified. Build requires devDependencies; production runtime requires the compiled contracts package as well as API/web output and workspace links.
- Startup does not migrate; migration tooling is explicit. `db:migrate` invokes development-only tsx, so it is not usable after a production-only install without a different documented procedure. A compiled `dist/db/migrate.js` is produced by the API build, but its production invocation/layout has not been validated here.
- README describes production intent but lacks a concrete DreamQuest artifact/install/migration/systemd runbook. Architecture leaves hostname, paths and service details open. Serving web is conditional on an existing static directory; a missing bundle can leave API startup successful but UI unavailable. Health is process health, not database readiness.
- README introduction still says phase 3E; structure describes import as dry-run-only despite explicit apply functionality documented in `scripts/import/README.md`. Later sections describe goals/progress while another section still calls them deferred. Preserve historical phase reports but update current-facing statements and document root `npm start`.

## 7. Categorized recommendations

Every finding below includes current behavior, reference comparison, action, priority and estimated implementation scope. Security findings are investigation needs, not confirmed vulnerabilities.

| ID / category | Current / reference | Recommended action | Priority | Scope |
| --- | --- | --- | --- | --- |
| A1 — Recommended standardization | No root check; reference sequences typecheck/lint/tests. | Add that real gate; document contracts emission and keep formatting/build separately explicit. | Medium | Small |
| A2 — Recommended standardization | Broad root Node range, absent workspace declarations/version file; reference tested `24.x` plus `.nvmrc`. | Verify on deployed Node 24 LTS, declare actually tested majors consistently in manifests/lock metadata/docs; optionally add version-manager hint. Evaluate future LTS intentionally, never treat 24 as permanent policy. | Medium | Small |
| A3 — Recommended standardization | Node/browser globals merged globally; reference scopes environments. | Scope API/scripts/config Node globals and web browser globals; preserve legitimate test/config environments. | Medium | Small |
| A4 — Recommended standardization | Reproducible lock/install convention exists; production build prerequisites are less explicit than reference. | Document dev-inclusive build install and separately validated production-only runtime procedure. | Medium | Small |
| B1 — Activus-specific improvement | README phase/import/deferred descriptions conflict with current code/docs; reference documents current behavior. | Refresh current overview, command table and import warnings; link authoritative maintenance docs without rewriting historical reports. | Medium | Small |
| B2 — Activus-specific improvement | Root tests skip absent workspace scripts; reference explicitly selects its only real suite. | Keep real API/web suites; document missing-script behavior and require future real suites in orchestration. No contracts placeholder test. | Low | Small |
| C1 — Acceptable difference | Contracts workspace and ordered builds; reference has two apps only. | Retain architecture and build prerequisites. | Low | Small (retain) |
| C2 — Acceptable difference | Root TS/Vitest, stricter ES2023 configs and more checked files/tests; reference uses workspace tools and ES2022. | Retain unless compatibility evidence supports changes; assess compiler upgrades separately. | Low | Small (retain) |
| C3 — Acceptable difference | Exact pins, native env loader, port 3000, `.doc`, root migrations; reference has some ranges, dotenv, port 8080, `docs`, API migrations. | Keep functional differences; no directory moves or new framework. | Low | Small (retain) |
| C4 — Acceptable difference | Explicit guarded DB and isolated browser suites; reference has optional integration tests in API suite. | Preserve separate commands and honest coverage reporting. DB tests can migrate/write their dedicated test database; exclude them from this read-only audit. | Low | Small (retain) |
| D1 — Potential issue | NVM blocks npm; production/dev vulnerabilities and outdated status unknown. | Repair trusted local runtime setup outside repository changes, rerun inventories and review actual paths/advisories before selecting fixes. | High | Small (initial investigation; fixes unknown) |
| D2 — Potential issue | No validated concrete DreamQuest deployment runbook; source migration command needs tsx; reference has compiled production migration guidance. | Confirm existing server workflow, contracts/workspace layout, static assets, runtime-only dependencies and explicit migration invocation in staging. Document backups and service environment. | High | Medium |
| D3 — Potential issue | Selected data filenames ignored, other private input names can be staged; reference excludes local data. | Decide whether all `data/` is private; broaden ignore rules or enumerate every private format and preserve any intentional fixtures explicitly. | Medium | Small |
| D4 — Potential issue | Toolchain uses TS 5 and Node 22 types while reference uses TS 7/Node 24 types; peer/install validation unavailable. | Verify clean install and compiler/linter compatibility on chosen supported runtime; align Node types intentionally. Do not force an upgrade solely for version equality. | Medium | Medium |

## 8. Proposed implementation sequence

1. Resolve local npm trust enforcement; capture separate production/full audits and outdated results. Investigate confirmed security issues first if any are reported.
2. Verify chosen supported Node baseline and clean lockfile install in an isolated checkout/CI; record compiler/linter compatibility. Synchronize declarations only after tests establish support.
3. Add aggregate check, scope lint globals, update current README/environment guidance, and close the private-data ignore gap. Keep changes focused and reviewable.
4. Validate the actual DreamQuest production layout and migration workflow in staging; document dev-inclusive build and runtime-only installation, static bundle and contracts availability.
5. For implementation verification, run typecheck, lint, ordinary tests, format check and build. Run DB/browser suites separately with their prerequisites and explicit authorization for test-database writes. Consider upgrades only from security or maintenance/compatibility evidence.

## 9. Open questions or decisions

- Which Node majors have actually passed Activus verification, and is the production server still on the supplied Node 24 baseline? Should a patch/npm version be recorded for builds?
- What existing DreamQuest deployment script, service working directory and artifact-copy strategy are authoritative? Does it preserve contracts and workspace links?
- Will production migrations use compiled JavaScript or a deliberately retained tooling installation? Which backup/restore procedure applies?
- Is all `data/` private, or are future tracked fixtures expected there?
- Is contracts output during `typecheck`/future `check` acceptable? Should formatting remain a separate gate as in Linksmith?
- Does missing static output warrant a production readiness failure? Resolve against the actual deployment model.

## 10. Verification limitations

Only static repository inspection and the listed version/security inventory attempts were performed. Git status was initially clean. No app code, manifests, lockfiles, migration files or deployment configuration were changed. No installs, fixes, builds, formatters, import commands, migrations, server startup or database tests were run; several would write generated files or database records and violate this audit's constraints. npm validation commands were not pursued after the trust failure. Historical passing results in `.doc` and Linksmith's reference are not fresh verification.

No registry advisory/outdated data, current upstream compatibility research, live server inspection, clean Linux install, production smoke test, comprehensive secret/history scan or backup validation was completed. A PowerShell JSON parsing attempt on the lockfile failed; its root/workspace metadata was inspected as text instead. Conclusions about scripts are static behavior assessments, not claims that those commands pass. Dependency and deployment recommendations remain subject to the investigation steps above.
