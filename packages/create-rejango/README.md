# create-rejango

Scaffold a modern, production-ready **React 19 + Django REST** full-stack application in seconds.

## Quick Start

```bash
# Interactive mode
npx create-rejango

# Non-interactive with recommended defaults (HttpOnly JWT, PostgreSQL, Tailwind v4, Docker, GitHub CI)
npx create-rejango my-app --yes

# Customize via flags
npx create-rejango my-app --auth session --db sqlite --styling css --no-docker
```

## CLI Options

| Flag | Values | Default | Description |
|------|--------|---------|-------------|
| `[project-name]` | `my-app` | `my-rejango-app` | Target directory & project slug |
| `--auth` | `jwt` \| `session` | `jwt` | In-memory JWT + `HttpOnly` refresh cookie, or Django Session + CSRF |
| `--db` | `postgresql` \| `sqlite` | `postgresql` | PostgreSQL 17 (`psycopg` v3) or SQLite |
| `--styling` | `tailwind` \| `css` | `tailwind` | Tailwind CSS v4 (`@tailwindcss/vite`) or semantic plain CSS |
| `--docker` / `--no-docker` | boolean | `--docker` | Multi-stage `uv` + Node 22 Dockerfiles, Nginx SPA proxy, WhiteNoise |
| `--ci` | `github` \| `none` | `github` | GitHub Actions workflow (`uv` + Ruff + Django tests + Vite build) |
| `-y, --yes` | boolean | `false` | Skip prompts and use defaults for unspecified options |
| `-f, --force` | boolean | `false` | Allow scaffolding into a non-empty directory |

## What's Included

- **Frontend**: React 19, Vite 6, TypeScript 5.8 (`strict`), React Router 7, Axios
- **Backend**: Django 5.2+ (5.2 LTS & 6.x compatible), Django REST Framework, `uv` (`pyproject.toml`), Ruff
- **Security-First Auth**:
  - **JWT mode**: Short-lived in-memory access tokens + `HttpOnly` rotated/blacklisted refresh cookies (zero tokens in `localStorage`) + concurrent 401 refresh mutex
  - **Session mode**: Django sessions + automatic CSRF priming & `X-CSRFToken` propagation
  - Custom email-based `User` model with full Django password validation & ready-to-run initial migrations
- **OpenAPI 3 & Health Probes**: Auto-generated `/api/schema/`, interactive Swagger UI at `/api/docs/`, and `/api/health/`
- **Production Infrastructure**: Multi-stage non-root `uv` Docker builds, WhiteNoise compressed static assets, healthchecked PostgreSQL 17, and SPA-ready Nginx routing

## License

MIT
