# CLAUDE.md

Guidance for AI coding assistants working in the Rejango monorepo.

## Monorepo Overview

Rejango is an npm workspaces monorepo for `create-rejango`, a CLI that scaffolds production-ready React 19 + Django 5.2+/6.x full-stack applications.

- `packages/create-rejango/src/` — TypeScript CLI source:
  - `cli.ts` — Flag parser (`--auth`, `--db`, `--ai`/`--no-ai`, `--styling`, `--docker`/`--no-docker`, `--ci`, `--yes`, `--force`), validation, and `ProjectConfig` types.
  - `prompts.ts` — Interactive `@inquirer/prompts` fallback for any option not passed via CLI flags.
  - `generator.ts` — Copies real files from `templates/base/` and overlays `templates/extras/{auth-*,styling-*,docker}`, substituting `__*__` tokens and emitting variant configs (`AGENTS.md`, optional `pgvector` migration, `docker-compose*.yml`, `vite.config.ts`, `Makefile` with `make api-types`, `.github/workflows/ci.yml`, `README.md`).
  - `index.ts` — Binary entrypoint (`create-rejango`).
- `packages/create-rejango/templates/` — Single source of truth for generated files (no separate `rejango-template` repo):
  - `base/` — Shared Django (`pyproject.toml` with `uv` + Ruff, WhiteNoise, `drf-spectacular`, email `User` model + `0001_initial.py`) and React 19 + Vite 6 files. Note `_gitignore` and `_env.example` are renamed to dotfiles during generation so `npm pack`/`publish` never strips `.gitignore`.
  - `extras/auth-jwt/` — In-memory access token + `HttpOnly` rotated/blacklisted refresh cookie views, URLs, tests, and Axios refresh-mutex client.
  - `extras/auth-session/` — Session auth + `/api/accounts/csrf/` prime endpoint + Axios `withXSRFToken` client & CSRF-enforced tests.
  - `extras/styling-tailwind/` & `extras/styling-css/` — Page components and stylesheets.
  - `extras/docker/` — `uv` multi-stage Dockerfiles and Nginx SPA/reverse-proxy configs.
- `packages/create-rejango/test/generator.test.ts` — Node `node:test` suite verifying CLI flag parsing, directory overwrite protection, and zero unreplaced `__*__` tokens across variants.

## Common Commands

```bash
npm install            # Install workspace dependencies
npm test               # Compile TypeScript & run CLI/generator unit tests
npm run build          # Compile CLI production bundle to packages/create-rejango/dist/src
npx changeset          # Create a release changeset
```

## Key Invariants

1. **Zero template drift**: Always edit files inside `packages/create-rejango/templates/` rather than embedding huge file bodies in `generator.ts`.
2. **Every generated Python file must pass Ruff (`E`, `F`, `I`, `UP`, `B`) and `ruff format --check`** across all four backend combinations (`jwt/session` × `postgresql/sqlite`).
3. **Every generated frontend variant must pass `eslint .` (zero warnings) and `tsc -b && vite build`**.
4. **No co-author signatures in commits**, and keep commit messages concise.
