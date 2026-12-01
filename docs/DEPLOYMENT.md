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
28 passed and 4 Docker-only cases skipped. Changes remain local and uncommitted.


Configuration references:
- [Docker Compose required-variable interpolation](https://docs.docker.com/reference/compose-file/interpolation/)
- [Pydantic settings environment parsing](https://pydantic.dev/docs/validation/latest/concepts/pydantic_settings/)
