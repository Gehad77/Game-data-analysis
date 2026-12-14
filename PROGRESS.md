# Implementation checklist
- [x] 1 Infrastructure, schema, authentication, landing and dashboard
- [ ] 2 Versioned case engine, library, briefing, mission workspace
- [ ] 3 Isolated SQL lab
- [ ] 4 Worker notebook
- [ ] 5 Evidence, characters, interviews and board
- [ ] 6 Evaluation and final report
- [ ] 7 Administration, subscriptions and release validation

## Phase 1 development report
Added apps/api, apps/web, public case summary, Alembic migration, Compose, scripts, tests, CI and documentation. Verified the production build, strict typing, schema consistency, account integration test and Chromium account flow including a mobile width check. Fixed an early form submission found by the first browser run. API tests emit a Starlette test client deprecation warning. CI has not run remotely.

Local reset outbox only. No playable missions yet. Next implement the versioned case library, briefing and server-side progression using clearly identified fixtures until authored materials arrive.

## Phase 2 · first playable review
Wrote docs/UI_DESIGN_SYSTEM.md before frontend work. Updated cases/case-001/public, apps/api/main.py, apps/web/app, tests/integration and tests/e2e. Added six text scenes with original SVG establishing art, report table and authenticated finding submission. The financial prompt and simplified completion rule are design decisions for this build. No SQL requirement yet. Later missions remain unavailable.

Two API tests passed, production build passed, Chromium registration through first finding, replay, skip, mobile width and persisted progress after re-login passed. Next steps are a versioned mission engine, coherent transaction data and isolated SQL. Tool and interview design specifications describe intended behavior only.

## Arabic and English
Arabic is the default. The language buttons switch the UI and case together and store the choice in the browser. The static demo now builds the same investigation component with scripts/demo. Run python3 tests/e2e/languages.py to check switching, RTL, Arabic amounts and mobile layout. Disabled unused setup-uv post-run caching after its failure on GitHub.

## Missions 2–4 · practice release
Added services/data-generator/review.py, shared lab and review components, SQL worker, authenticated mission routes and browser-local demo progress. Added hints, previews, CSV downloads, annual chart and tests. Checked annual totals, access order, rejected findings, SQL-derived submissions, phone layout, language switching and reload. The 24-row raw training export is illustrative. It does not cover the full case generator, isolated PostgreSQL SQL service, Python notebooks or subsequent chapters. The static edition checks public practice answers locally. The API enforces separate authenticated progression.
