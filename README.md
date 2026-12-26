# Rejango

**Modern React 19 + Django REST scaffolding built for 2027.**

Scaffold a clean, security-hardened full-stack TypeScript + Python project in one command — powered by **Vite 6**, **Django 5.2+ / 6.x**, **uv**, **Ruff**, **HttpOnly cookie auth**, and **OpenAPI 3**.

```bash
npx create-rejango my-app
```

---

## Why Rejango?

Most React + Django boilerplates are either abandoned Webpack/pip relics, store raw JWTs in `localStorage` (exposing sessions to XSS), or ship 40,000 lines of SaaS lock-in you immediately have to delete.

**Rejango gives you the clean 20% foundation every serious React + Django app needs — and nothing you have to rip out:**

- **Zero `localStorage` tokens**: JWT mode keeps short-lived access tokens strictly in memory, stores rotated/blacklisted refresh tokens in `HttpOnly` cookies, and deduplicates concurrent `401` refreshes with an in-flight mutex.
- **First-class Session + CSRF option**: Prefer classic Django sessions? `--auth session` configures CSRF priming (`/api/accounts/csrf/`) and Axios `X-CSRFToken` handling out of the box.
- **2027 Python toolchain**: Native **`uv`** (`pyproject.toml`, sub-second dependency resolution), **`Ruff`** linting & formatting, and **`psycopg` v3** (Python 3.12–3.14 ready).
- **Modern React 19 frontend**: Vite 6, strict TypeScript 5.8, React Router 7 protected/guest routes, and **Tailwind CSS v4** (or clean modern CSS variables).
- **Built-in OpenAPI & Healthchecks**: `/api/schema/`, interactive Swagger UI at `/api/docs/` (`drf-spectacular`), and `/api/health/` ready for container orchestrators.
- **Production-ready Docker**: Multi-stage non-root `uv` + Gunicorn images, WhiteNoise static asset serving, healthchecked PostgreSQL 17, and Nginx SPA deep-link routing.
- **AI & CI friendly CLI**: Interactive prompts for humans, deterministic flags (`--yes --auth jwt --db postgresql ...`) for scripts and AI coding agents.

---

## Quick Start

### Interactive

```bash
npx create-rejango
```

### Non-Interactive (Flags)

```bash
# Default stack: JWT (HttpOnly refresh) + PostgreSQL 17 + Tailwind v4 + Docker + GitHub Actions
npx create-rejango my-app --yes

# Lightweight local stack: Session auth + SQLite + Plain CSS + No Docker
npx create-rejango my-app --auth session --db sqlite --styling css --no-docker
```

### CLI Flags

| Option | Choices | Default |
|--------|---------|---------|
| `--auth` | `jwt`, `session` | `jwt` |
| `--db` | `postgresql`, `sqlite` | `postgresql` |
| `--styling` | `tailwind`, `css` | `tailwind` |
| `--docker` / `--no-docker` | — | `--docker` |
| `--ci` | `github`, `none` | `github` |
| `-y, --yes` | — | Use defaults without prompting |
| `-f, --force` | — | Write into a non-empty target folder |

---

## Generated Project Layout

```text
my-app/
├── backend/
│   ├── apps/
│   │   ├── accounts/          # Email User model, migrations, cookie JWT or Session auth, tests
│   │   └── core/              # TimestampedModel, IsOwner permission, /api/health/ probe
│   ├── config/
│   │   ├── settings/          # Split base.py, development.py, production.py
│   │   └── urls.py            # /admin/, /api/health/, /api/schema/, /api/docs/, /api/accounts/
│   ├── Dockerfile             # Fast uv development image
│   ├── Dockerfile.prod        # Multi-stage non-root Gunicorn + WhiteNoise image
│   ├── manage.py
│   └── pyproject.toml         # Managed with uv (PEP 621 compatible)
├── frontend/
│   ├── src/
│   │   ├── api/               # Axios client (refresh mutex or CSRF) + typed auth endpoints
│   │   ├── contexts/          # React 19 AuthProvider & context
│   │   ├── hooks/             # useAuth() hook
│   │   ├── pages/             # Home, Login, Register, Dashboard
│   │   └── router/            # ProtectedRoute & GuestRoute wrappers
│   ├── Dockerfile
│   ├── Dockerfile.prod        # Multi-stage Vite -> Nginx SPA server
│   └── vite.config.ts
├── nginx/
│   └── default.conf           # Production reverse proxy (/api, /admin, /static, /)
├── .github/workflows/ci.yml   # Automated Ruff, migration check, Django tests, ESLint & Vite build
├── docker-compose.yml
├── docker-compose.prod.yml
└── Makefile
```

---

## Repository Architecture & Maintenance

This repository is an npm workspaces monorepo designed for zero template drift:

- **[packages/create-rejango](packages/create-rejango)** — Published npm CLI package (`create-rejango`).
- **[packages/create-rejango/templates](packages/create-rejango/templates)** — Real `.py`, `.tsx`, and Docker source files (`base/` + `extras/` overlays) bundled directly with the CLI — no duplicated reference repository to fall out of sync.
- **[.github/workflows/ci.yml](.github/workflows/ci.yml)** — Runs CLI unit tests plus a full end-to-end matrix that scaffolds real projects and verifies `ruff`, `makemigrations --check`, `check --deploy`, `manage.py test`, `eslint`, and `vite build`.
- **[.github/workflows/release.yml](.github/workflows/release.yml)** — Automated versioning via **Changesets** and **npm Provenance (OIDC)**.

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development instructions and [SECURITY.md](SECURITY.md) for vulnerability reporting.

## License

[MIT](LICENSE)
