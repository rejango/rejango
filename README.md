# Rejango

[![CI](https://github.com/rejango/rejango/actions/workflows/ci.yml/badge.svg)](https://github.com/rejango/rejango/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/create-rejango?color=2563eb)](https://www.npmjs.com/package/create-rejango)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)

**The Agent-Ready React 19 + Django REST Starter.**

Scaffold a deterministic, security-hardened full-stack TypeScript + Python project in two seconds — powered by **Vite 6**, **Django 5.2+ / 6.x**, **uv**, **Ruff**, **HttpOnly cookie auth**, **OpenAPI -> TypeScript sync**, and optional **`pgvector`**.

```bash
npx create-rejango my-app
```

<p align="center">
  <img src="./assets/demo.svg" alt="npx create-rejango interactive terminal demo" width="840" />
</p>

---

## Why Rejango?

When humans or AI coding agents (Claude Code, Cursor, Codex, Antigravity) scaffold a React + Django app from scratch, they routinely burn tokens and still introduce `localStorage` JWTs (XSS risk), legacy `pip requirements.txt`, drifted frontend types, broken CSRF/CORS, and broken Nginx SPA routing.

**Rejango gives both developers and AI agents a verified golden foundation out of the box:**

- **Built for AI Coding Agents (`AGENTS.md` + `CLAUDE.md` + `specs/`)**: Every generated project includes variant-specific instructions for AI agents, plus a Spec-Driven Development (`specs/`) workflow so agents follow your exact auth, tooling, and verification rules.
- **Zero-Drift OpenAPI -> TypeScript Sync (`make api-types`)**: Exports Django REST Framework's OpenAPI 3 schema (`drf-spectacular`) and compiles strict TypeScript definitions (`openapi-typescript`) into `frontend/src/types/openapi.d.ts` in one command.
- **Optional `pgvector` AI Readiness (`--ai`)**: One flag adds `pgvector`, switches Docker/CI to `pgvector/pgvector:pg17`, and ships an initial `VectorExtension()` migration ready for `VectorField` embeddings and RAG.
- **Zero `localStorage` Tokens**: JWT mode keeps short-lived access tokens strictly in memory, stores rotated/blacklisted refresh tokens in `HttpOnly` cookies, and deduplicates concurrent `401` refreshes with an in-flight mutex.
- **First-Class Session + CSRF Option**: Prefer classic Django sessions? `--auth session` configures CSRF priming (`/api/accounts/csrf/`) and Axios `X-CSRFToken` handling out of the box.
- **2027 Python & React Toolchain**: Native **`uv`** (`pyproject.toml`, sub-second installs), **`Ruff`** linting & formatting, **`psycopg` v3** (Python 3.12–3.14 ready), **React 19**, **Vite 6**, and **Tailwind CSS v4**.
- **Production-Ready Docker**: Multi-stage non-root `uv` + Gunicorn images, WhiteNoise static asset serving, healthchecked PostgreSQL 17, and Nginx SPA deep-link routing.

---

## Quick Start

### Interactive

```bash
npx create-rejango
```

### Non-Interactive (Flags for Scripts & AI Agents)

```bash
# Default stack: JWT (HttpOnly refresh) + PostgreSQL 17 + Tailwind v4 + Docker + GitHub Actions
npx create-rejango my-app --yes

# AI / RAG ready stack with pgvector enabled
npx create-rejango my-ai-app --ai --yes

# Lightweight local stack: Session auth + SQLite + Plain CSS + No Docker
npx create-rejango my-app --auth session --db sqlite --styling css --no-docker
```

### CLI Flags

| Option | Choices | Default |
|--------|---------|---------|
| `--auth` | `jwt`, `session` | `jwt` |
| `--db` | `postgresql`, `sqlite` | `postgresql` |
| `--ai` / `--no-ai` | — | `--no-ai` (`--ai` enables `pgvector` on PostgreSQL) |
| `--styling` | `tailwind`, `css` | `tailwind` |
| `--docker` / `--no-docker` | — | `--docker` |
| `--ci` | `github`, `none` | `github` |
| `-y, --yes` | — | Use defaults without prompting |
| `-f, --force` | — | Write into a non-empty target folder |

---

## Generated Project Layout

```text
my-app/
├── AGENTS.md                  # Variant-exact guardrails & commands for AI coding agents
├── CLAUDE.md                  # Points Claude Code directly to @AGENTS.md
├── specs/
│   └── README.md              # Spec-Driven Development feature template
├── backend/
│   ├── apps/
│   │   ├── accounts/          # Email User model, migrations, cookie JWT or Session auth, tests
│   │   └── core/              # TimestampedModel, IsOwner, /api/health/, optional pgvector migration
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
│   │   ├── router/            # ProtectedRoute & GuestRoute wrappers
│   │   └── types/             # Auth types + auto-generated openapi.d.ts
│   ├── Dockerfile
│   ├── Dockerfile.prod        # Multi-stage Vite -> Nginx SPA server
│   └── vite.config.ts
├── nginx/
│   └── default.conf           # Production reverse proxy (/api, /admin, /static, /)
├── .github/workflows/ci.yml   # Automated Ruff, migration/schema check, Django tests, ESLint & Vite build
├── docker-compose.yml
├── docker-compose.prod.yml
└── Makefile                   # dev, migrate, test, lint, schema, api-types
```

---

## Repository Architecture & Maintenance

This repository is an npm workspaces monorepo designed for zero template drift:

- **[packages/create-rejango](packages/create-rejango)** — Published npm CLI package (`create-rejango`).
- **[packages/create-rejango/templates](packages/create-rejango/templates)** — Real `.py`, `.tsx`, and Docker source files (`base/` + `extras/` overlays) bundled directly with the CLI.
- **[.github/workflows/ci.yml](.github/workflows/ci.yml)** — Runs CLI unit tests plus a full end-to-end matrix that scaffolds real projects (including `--ai` with `pgvector`) and verifies `ruff`, `makemigrations --check`, `spectacular --validate`, `openapi-typescript`, `check --deploy`, `manage.py test`, `eslint`, and `vite build`.
- **[.github/workflows/release.yml](.github/workflows/release.yml)** — Automated versioning via **Changesets** and **npm Provenance (OIDC)**.

See [CONTRIBUTING.md](CONTRIBUTING.md) for local development instructions and [SECURITY.md](SECURITY.md) for vulnerability reporting.

## License

[MIT](LICENSE)
