# Data Detective
Every dataset hides a story. Find the truth.

Phase 1 development build. See [architecture](docs/architecture.md) and [progress](PROGRESS.md). Open CASE_001 from the dashboard to play the six-scene briefing and first financial review. See [UI design system](docs/UI_DESIGN_SYSTEM.md). Missions 2–4 use fictional batch extracts and a local SQL lab. Python and missions 5–9 remain pending.

From the repository root with Node 24, Python 3.12, uv, OpenSSL and Docker Compose v2 installed, run:

    scripts/setup
    scripts/start

Setup generates a local random PostgreSQL password in .env if absent. Keep it with the database volume. If supplying your own .env use a random hex password. Compose runs PostgreSQL and Redis on loopback. Next serves port 3000 and proxies to FastAPI on 8000 (OpenAPI at /docs on the API port). Stop the foreground process with Ctrl+C and use docker compose stop to stop data services.

For development recovery, request a reset and open the path in the corresponding .dev/*.mail file on the same web origin. Treat these files as secrets. No production mail delivery is configured. Before public deployment use a dedicated unprivileged database role, a mail provider, TLS, SECURE_COOKIE=true, and gateway rate limits.

## Verification
    .venv/bin/alembic check
    .venv/bin/python -m pytest -q
    npm --prefix apps/web run build

With the server running and system Python Playwright plus /usr/bin/chromium installed, run python3 tests/e2e/account.py. This creates a randomized development account.

## Practice edition
Run python3 services/data-generator/review.py to regenerate the small training extracts. Run scripts/demo and serve demo/ over HTTP. The HTML requires its adjacent worker and sql-asm.js files. Run python3 -m http.server 4173 --bind 127.0.0.1 -d demo and then python3 tests/e2e/review.py. Use python3 tests/e2e/languages.py for the language regression checks.

The browser runs SELECT queries with sql.js in a disposable SQLite worker with a six-second timeout and 100 displayed rows. This practice tool has no connection to the application database. Recopy sql-asm.js and its license from the pinned npm package into apps/web/public when upgrading. Pages stores completed mission count on the device and its practice materials are public. Keep restricted content out of this build.
