# Contributing to Rejango

Thanks for helping improve **Rejango**!

## Architecture Overview

Rejango is an npm workspaces monorepo with a single source of truth for templates:

- `packages/create-rejango/src/` — The TypeScript CLI (`cli.ts`, `prompts.ts`, `generator.ts`, `index.ts`).
- `packages/create-rejango/templates/base/` — Shared React 19 + Django 5.2+ full-stack files.
- `packages/create-rejango/templates/extras/` — Composable overlays (`auth-jwt`, `auth-session`, `styling-tailwind`, `styling-css`, `docker`).
- `packages/create-rejango/test/` — Automated Node test suite validating flag parsing and generated project variants.

Note: Dotfiles inside `templates/` are named `_gitignore` and `_env.example` so `npm publish` preserves them in the tarball; `generator.ts` renames them to `.gitignore` and `.env.example` during scaffolding.

## Local Development

### Prerequisites
- **Node.js 20.11+** (Node 22 recommended)
- **[uv](https://docs.astral.sh/uv/)** (for running generated Django backend checks locally)

### Setup & Test

```bash
npm install
npm test
npm run build
```

### Try the CLI Locally

```bash
mkdir -p .tmp-e2e && cd .tmp-e2e
node ../packages/create-rejango/dist/src/index.js demo-app --yes
```

### Verify a Generated Project End-to-End

```bash
cd .tmp-e2e/demo-app/backend
uv sync --group dev
uv run ruff check .
uv run ruff format --check .
uv run python manage.py makemigrations --check --dry-run
uv run python manage.py test

cd ../frontend
npm install
npm run lint
npm run build
```

## Pull Request Checklist

1. Keep templates minimal, secure by default, and idiomatic.
2. Ensure all template variants pass `npm test` and the E2E matrix checks (`ruff`, `manage.py check --deploy`, `manage.py test`, `eslint`, `tsc -b && vite build`).
3. Run `npx changeset` from the repo root if your PR changes CLI behavior or generated templates.
