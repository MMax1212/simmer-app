# Deployment readiness

Task 1 configures deployment inputs. It does not deploy the app or establish PostgreSQL
runtime support. PostgreSQL connectivity/migrations, container execution and hosting are
subsequent tasks on deployment-readiness.

## Configuration files and environments

Local Python development can still use backend/.env.example and SQLite defaults.
Container deployment uses a separate root file:

```sh
cp .env.staging.example .env.staging
```

Fill in the blank SECRET_KEY and DATABASE_URL before validating the Compose file.
Real .env variants are gitignored; examples remain tracked. Do not put backend secrets
in VITE_ variables, which are embedded in public frontend assets.

| Variable | Deployment behavior |
| --- | --- |
| ENVIRONMENT | Defaults to staging in Compose; set production for a production release. Local Python defaults to development. |
| SECRET_KEY | Required; generate a unique random key. Blank, short and known example values are rejected. Length alone does not prove randomness. |
| DATABASE_URL | Required explicitly; never silently selects the local SQLite database in cloud modes. PostgreSQL driver/runtime support is task 2. |
| CORS_ORIGINS | Required JSON array of exact website origins. Example: '["https://simmer.example"]'. Use [] intentionally when cross-origin access is unnecessary. |
| DB_SSL_MODE | Forwarded to settings; Compose defaults to require. Applies only to PostgreSQL; driver/TLS verification remains task 2. |
| DB_POOL_SIZE | Default 5, minimum 1. |
| DB_MAX_OVERFLOW | Default 10, minimum 0. |
| DB_POOL_TIMEOUT | Default 30 seconds, must be positive. |
| DB_POOL_PRE_PING | Default true; reconnect handling for stale pooled connections. |

Generate a key using the standard Python secrets module, then place the result in the
hosting secret manager or the untracked environment file:

```sh
python3 -c 'import secrets; print(secrets.token_urlsafe(48))'
```

The root file is for Compose interpolation; merely putting values there does not expose
them to a container. docker-compose.staging.yml explicitly forwards the supported settings.
The default CORS_ORIGINS comma-separated string was removed because Pydantic expects JSON.
Explicit SQLite is allowed for an intentional local staging trial, but is not a substitute
for PostgreSQL release verification. Container volume permissions remain a task 4 check.

## Validate without starting services

With Docker Compose installed, this parses/interpolates the deployment configuration:

```sh
docker compose --env-file .env.staging -f docker-compose.staging.yml config --quiet
```

Missing required inputs cause an error before containers start. The quiet option avoids
printing resolved secrets. Successful Compose parsing does not prove application startup,
valid credentials or database connectivity. Settings add validation when the app starts.
Startup validation messages omit input values so supplied configuration is not echoed.

The manifest also accepts ENVIRONMENT=production using a separately configured environment
file. Development mode is intended for local work; do not select it on hosted deployments.
Never reuse the old shared staging placeholder secret.

## Test rationale

Deployment tests were added before fixes: eight failed and two passed. Four actual Compose
CLI cases were skipped locally because Docker is not installed. Tests check required cloud
inputs, published/blank secrets, real environment JSON parsing, forwarded database options,
pool bounds, explicit same-origin choices, preserved local defaults and sanitized errors.
The sanitized-error regression first failed, then passed with hidden input values enabled.

The existing INF-4.0.2 strong-key success case now supplies its intended database and CORS
choices; its secret-validation assertions are retained. CLI tests use only synthetic values
and an empty environment file, so a developer's secrets cannot satisfy missing-input tests.
They check actual Compose interpolation on machines that provide Docker; no daemon needed.

Locally the Compose YAML was parsed independently, but Docker interpolation/container
execution is unverified. Do not report skipped CLI cases as passing. Full backend regression: 327 passed, 4 Docker-only cases skipped, and two existing
dependency/duplicate-follow warnings. Focused configuration/infrastructure coverage:
28 passed and 4 Docker-only cases skipped on the initial local run. Task 1 was later
pushed as ff954aa and passed all GitHub CI checks.


Configuration references:
- [Docker Compose required-variable interpolation](https://docs.docker.com/reference/compose-file/interpolation/)
- [Pydantic settings environment parsing](https://pydantic.dev/docs/validation/latest/concepts/pydantic_settings/)


## Task 2 — PostgreSQL connection and migration wiring (local)

Install updated backend requirements before running this increment:

```sh
python -m pip install -r backend/requirements.txt
```

Psycopg 3 is now an explicit dependency, including its binary client libraries.
Generic postgres:// and postgresql:// URLs normalize to postgresql+psycopg:// rather
than relying on SQLAlchemy's version-dependent default driver. Explicit driver names
are preserved; only Psycopg 3 is installed by this project. SQLite URL behavior is unchanged.

SQLAlchemy URL parsing preserves encoded usernames/passwords and repeated query values
such as multiple host parameters. DB_SSL_MODE is added only when the PostgreSQL URL does
not already specify sslmode; stronger explicit modes such as verify-full are preserved.
Invalid URL/port errors are generic instead of echoing malformed connection values.

Both application startup and Alembic now use normalize_database_url. A programmatic
migration database_url override selects its own target but still receives the same driver
and SSL normalization. A caller-supplied migration connection remains caller-owned.
Migration-created engines use NullPool and are disposed even if connection/upgrade fails.

### Why these tests

The initial test-first cases produced seven failures and four passes. Thirteen focused
cases now cover driver aliases, encoded credentials, SSL/query preservation, actual driver
import/engine construction, SQLite compatibility, both Alembic URL sources, cleanup after
connection failure and generic malformed-input errors. The malformed-port case first failed
before its parser error handling was corrected. Comments explain each regression risk.

The Alembic wiring tests capture the URL requested by the real migration runner and route
execution to a disposable SQLite database. They verify upgrades reach the current revision,
not PostgreSQL migration syntax or network connectivity. Engine construction imports the
real driver but does not open a connection. Do not describe these as PostgreSQL runtime tests.

### Verification boundary

Task 1 was pushed as ff954aa; its GitHub CI passed backend, frontend/build and browser checks.
Task 2 changes remain local/uncommitted, with no further pushes or updates to main.
The updated driver was installed in the local Python environment. All 13 focused cases pass.
Full backend regression: 340 passed, 4 Docker-only tests skipped, two existing warnings.

No PostgreSQL server or Docker CLI is available locally. Task 3 must run migrations and
application queries against real PostgreSQL, including discovery ranking, before deployment
readiness can be claimed. Docker image execution is still a separate container check.

References:
- [Psycopg installation](https://www.psycopg.org/install/)
- [SQLAlchemy PostgreSQL drivers](https://docs.sqlalchemy.org/en/20/dialects/postgresql.html)
