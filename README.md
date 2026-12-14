# Data Detective
Every dataset hides a story. Find the truth.

Phase 1 development build. See [architecture](docs/architecture.md) and [progress](PROGRESS.md). Open CASE_001 from the dashboard to play the six-scene briefing and first financial review. See [UI design system](docs/UI_DESIGN_SYSTEM.md). The SQL and Python labs and missions 2–9 are pending.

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
