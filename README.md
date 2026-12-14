# Data Detective · Evergreen
Open the full application at port 3000, register, open the case and choose Guided or Open. Switch languages in the header. The two modes have separate saved work and use the same read-only SQLite snapshot. PostgreSQL stores accounts and game state. Redis limits requests.

## Local setup
Use Node 24, Python 3.12, uv, OpenSSL and Docker Compose v2. From the repository root run:

    scripts/setup
    scripts/start

Setup generates a random password in .env if absent. Keep it with the database volume. The script applies Alembic migrations and installs the Python notebook runtime from npm plus wheels verified against Pyodide's lock. API docs are on port 8100 at /docs. Stop the app with Ctrl+C and data services with docker compose stop.

## Private provisioning
The current development machine has the reviewed case under private/evergreen. Do not commit, serve or put that directory in any frontend build. On another host securely restore the reviewed runtime files listed in [the operations guide](docs/evergreen.md) to the backend only. Without that mount, case access fails closed. Never substitute the old sample records.

For local password recovery, read the matching .dev/*.mail file. Production requires an email provider, TLS, secure cookies, a least-privilege application database role, a reverse proxy with request size controls, and infrastructure resource limits.

## Tests
    .venv/bin/alembic check
    .venv/bin/python -m pytest -q
    npm --prefix apps/web run build

With a provisioned server running and Playwright plus Chromium installed, use python3 tests/e2e/account.py and python3 tests/e2e/notebook.py. The complete investigation replay uses private materials and is excluded from version control.

## GitHub Pages

[Open the browser edition](https://gehad77.github.io/Game-data-analysis/ar.html). Choose the original evergreen_player.zip or evergreen.sqlite on your device. The database stays on the device. Browser storage is local to each browser profile. This edition supports SQL, Python, both modes and report export. It validates completeness only. Official scoring and account sync require the authenticated application. The older four-mission sample is under practice/.

After scripts/setup, run node browser-site/build.mjs /tmp/evergreen-site from apps/web with a fresh output directory. Serve the output over HTTPS or localhost. Publish only that directory to gh-pages. Do not publish private material.
