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

## Evergreen · real database and two modes

The authenticated app now supersedes the four-mission practice flow. Files include apps/api/investigation.py and casework.py, an Alembic investigation migration, the web workspace, guide, notebook, evidence archive, report components, runtime and inspection scripts, and tests. See docs/evergreen.md.

The SQLite file extracted from the player ZIP passed integrity checks. Verified departments 24, employees 642, transactions 300000, confirmations 300000, adjustments 30000, review events 369313, documents 16 and annual reports 5. Total 1000000. Executed the supplied reference SQL privately and independently verified every annual amount using integer piasters. Confirmations and adjustments have unique transaction references. Adjustments and residual gaps can coexist. No migration of the case to PostgreSQL was needed.

Current-machine checks passed:
- Alembic schema check and optimized Next build.
- Ten pytest cases with private mount, including actual pagination, result limits, authorization, SQLite timeout and user/mode isolation. One Starlette test client deprecation warning.
- Chromium account persistence and mobile width test, real pandas DataFrame rendering, cancellation, restart and saved output recovery.
- Private browser replay using supplied records from registration through report in Open and Guided. The guided run submitted nine findings and the tenth report, with reload after question three. Both modes rejected an incomplete evidence chain before accepting a supported verdict. Fixed a disabled submit button after question nine. The private replay and answer key stay outside Git.

Outstanding limitations:
- A running full-stack deployment with the private backend mount is needed. The historical public Pages demo does not run this version. CI without private data skips the real database test. Do not publish the developer ZIP, private generator, reference script or answers.
- Structured grading checks monetary values, dates, references, interpretations and report consistency. Free-form prose is not independently fact-checked. Client Python output is not attested. Additional review is needed for high-stakes scoring.
- The board is a labeled link editor and the timeline is document-based. No freeform spatial canvas. SQL and CSV pages are bounded. The notebook receives paginated results, not a full database copy. Production hardening, backup provisioning, deployment, and multi-device edit conflict handling remain.

## GitHub Pages browser edition
The public entry point accepts the original player SQLite file or player ZIP locally. The read-only WebAssembly worker checks the snapshot digest, pages through a Blob and returns bounded results. Opening the ZIP temporarily requires memory for decompression. SQL, pandas cells, document browsing, links and draft answers run locally. Evidence text stays in its original language. Guided progress checks submission completeness only. Final reports download as JSON. No official grades, accounts or synchronization are offered by the browser edition. Neither the private rubric nor the supplied data archive is included in the site. The previous training exercise is available under practice/.
