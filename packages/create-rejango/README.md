# create-rejango

Scaffold an **Agent-Ready React 19 + Django REST** full-stack application in seconds.

## Quick Start

```bash
# Interactive mode
npx create-rejango

# Non-interactive defaults (HttpOnly JWT, PostgreSQL 17, Tailwind v4, Docker, GitHub CI)
npx create-rejango my-app --yes

# With pgvector AI support enabled
npx create-rejango my-ai-app --ai --yes

# Lightweight local stack
npx create-rejango my-app --auth session --db sqlite --styling css --no-docker
```

## CLI Options

| Flag | Values | Default | Description |
|------|--------|---------|-------------|
| `[project-name]` | `my-app` | `my-rejango-app` | Target directory & project slug |
| `--auth` | `jwt` \| `session` | `jwt` | In-memory JWT + `HttpOnly` refresh cookie, or Django Session + CSRF |
| `--db` | `postgresql` \| `sqlite` | `postgresql` | PostgreSQL 17 (`psycopg` v3) or SQLite |
| `--ai` / `--no-ai` | boolean | `--no-ai` | Add `pgvector`, `pgvector/pgvector:pg17`, and `VectorExtension()` migration |
| `--styling` | `tailwind` \| `css` | `tailwind` | Tailwind CSS v4 (`@tailwindcss/vite`) or semantic plain CSS |
| `--docker` / `--no-docker` | boolean | `--docker` | Multi-stage `uv` + Node 22 Dockerfiles, Nginx SPA proxy, WhiteNoise |
| `--ci` | `github` \| `none` | `github` | GitHub Actions workflow (`uv` + Ruff + OpenAPI check + Django tests + Vite) |
| `-y, --yes` | boolean | `false` | Skip prompts and use defaults for unspecified options |
| `-f, --force` | boolean | `false` | Allow scaffolding into a non-empty directory |

## Agent-Ready Features

- **`AGENTS.md` + `CLAUDE.md` + `specs/`**: Tailored instructions for Claude Code, Cursor, Codex, and Antigravity plus a Spec-Driven Development feature template.
- **One-command OpenAPI -> TypeScript sync (`make api-types`)**: Validates DRF's OpenAPI 3 schema via `drf-spectacular` and generates `frontend/src/types/openapi.d.ts` via `openapi-typescript`.
- **Optional `pgvector` (`--ai`)**: Ready for `VectorField` embeddings and RAG out of the box.
- **Security-first auth**: Zero `localStorage` tokens (`HttpOnly` rotated refresh cookies + in-memory access tokens with concurrent 401 refresh mutex, or CSRF-hardened Django sessions).

## License

MIT
