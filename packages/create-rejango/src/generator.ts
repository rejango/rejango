import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ora from "ora";
import type { ProjectConfig } from "./cli.js";

function resolveTemplatesRoot(): string {
  const currentDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(currentDir, "../../templates"),
    join(currentDir, "../templates"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("Unable to locate create-rejango templates directory.");
}

function snakeName(name: string): string {
  return name.replace(/-/g, "_");
}

function renameDotfile(filename: string): string {
  if (filename === "_gitignore") return ".gitignore";
  if (filename === "_env.example") return ".env.example";
  return filename;
}

function copyTemplateTree(
  srcDir: string,
  destDir: string,
  replacements: Record<string, string>,
): void {
  mkdirSync(destDir, { recursive: true });
  for (const entry of readdirSync(srcDir)) {
    const srcPath = join(srcDir, entry);
    const destPath = join(destDir, renameDotfile(entry));
    const stats = statSync(srcPath);
    if (stats.isDirectory()) {
      copyTemplateTree(srcPath, destPath, replacements);
    } else {
      let content = readFileSync(srcPath, "utf8");
      for (const [token, value] of Object.entries(replacements)) {
        content = content.replaceAll(token, value);
      }
      mkdirSync(dirname(destPath), { recursive: true });
      writeFileSync(destPath, content, "utf8");
    }
  }
}

function writeText(base: string, relPath: string, content: string): void {
  const fullPath = join(base, relPath);
  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, content, "utf8");
}

function postgresImage(config: ProjectConfig): string {
  return config.ai ? "pgvector/pgvector:pg17" : "postgres:17-alpine";
}

function buildDatabaseSettings(config: ProjectConfig): string {
  if (config.database === "sqlite") {
    return `DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}`;
  }

  const sn = snakeName(config.name);
  return `DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("POSTGRES_DB", "${sn}"),
        "USER": os.environ.get("POSTGRES_USER", "${sn}"),
        "PASSWORD": os.environ.get("POSTGRES_PASSWORD", "${sn}"),
        "HOST": os.environ.get("POSTGRES_HOST", "localhost"),
        "PORT": os.environ.get("POSTGRES_PORT", "5432"),
    }
}`;
}

function buildAuthRestSettings(config: ProjectConfig): string {
  if (config.auth === "jwt") {
    return `REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

JWT_REFRESH_COOKIE_NAME = "refresh_token"
JWT_REFRESH_COOKIE_SECURE = False
JWT_REFRESH_COOKIE_SAMESITE = "Lax"
JWT_REFRESH_COOKIE_PATH = "/api/accounts/"`;
  }

  return `REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ("rest_framework.authentication.SessionAuthentication",),
    "DEFAULT_PERMISSION_CLASSES": ("rest_framework.permissions.IsAuthenticated",),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}`;
}

function buildExtraBackendDeps(config: ProjectConfig): string {
  const deps: string[] = [];
  if (config.auth === "jwt") {
    deps.push('    "djangorestframework-simplejwt>=5.4,<6.0",\n');
  }
  if (config.database === "postgresql" && config.ai) {
    deps.push('    "pgvector>=0.3.6,<1.0",\n');
  }
  if (config.database === "postgresql") {
    deps.push('    "psycopg[binary]>=3.2,<4.0",\n');
  }
  return deps.join("");
}

function buildPgvectorMigration(): string {
  return `from django.db import migrations
from pgvector.django import VectorExtension


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        VectorExtension(),
    ]
`;
}

function buildBackendEnvExample(config: ProjectConfig): string {
  const sn = snakeName(config.name);
  const lines = [
    "DJANGO_SECRET_KEY=replace-with-a-long-random-secret",
    "DJANGO_SETTINGS_MODULE=config.settings.development",
  ];
  if (config.database === "postgresql") {
    lines.push(
      `POSTGRES_DB=${sn}`,
      `POSTGRES_USER=${sn}`,
      `POSTGRES_PASSWORD=${sn}`,
      `POSTGRES_HOST=${config.docker ? "db" : "localhost"}`,
      "POSTGRES_PORT=5432",
    );
  }
  return lines.join("\n") + "\n";
}

function buildFrontendPackageJson(config: ProjectConfig): string {
  const dependencies: Record<string, string> = {
    axios: "^1.8.0",
    react: "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.2.0",
  };
  const devDependencies: Record<string, string> = {
    "@eslint/js": "^9.20.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    eslint: "^9.20.0",
    "eslint-plugin-react-hooks": "^5.1.0",
    "eslint-plugin-react-refresh": "^0.4.19",
    globals: "^15.15.0",
    "openapi-typescript": "^7.6.0",
    typescript: "^5.8.0",
    "typescript-eslint": "^8.24.0",
    vite: "^6.2.0",
  };

  if (config.styling === "tailwind") {
    devDependencies["@tailwindcss/vite"] = "^4.0.0";
    devDependencies["tailwindcss"] = "^4.0.0";
  }

  return (
    JSON.stringify(
      {
        name: `${config.name}-frontend`,
        private: true,
        version: "0.1.0",
        type: "module",
        scripts: {
          dev: "vite",
          build: "tsc -b && vite build",
          preview: "vite preview",
          lint: "eslint .",
          "generate:types": "openapi-typescript ./openapi.json -o ./src/types/openapi.d.ts",
        },
        dependencies,
        devDependencies,
      },
      null,
      2,
    ) + "\n"
  );
}

function buildViteConfig(config: ProjectConfig): string {
  const imports = [
    'import { defineConfig } from "vite";',
    'import react from "@vitejs/plugin-react";',
  ];
  const plugins = ["react()"];
  if (config.styling === "tailwind") {
    imports.push('import tailwindcss from "@tailwindcss/vite";');
    plugins.push("tailwindcss()");
  }
  const backendHost = config.docker ? "backend" : "localhost";

  return `${imports.join("\n")}

export default defineConfig({
  plugins: [${plugins.join(", ")}],
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://${backendHost}:8000",
        changeOrigin: true,
      },
    },
  },
});
`;
}

function buildDockerCompose(config: ProjectConfig): string {
  const sn = snakeName(config.name);
  const pgImg = postgresImage(config);
  const dbService =
    config.database === "postgresql"
      ? `  db:
    image: ${pgImg}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: ${sn}
      POSTGRES_USER: ${sn}
      POSTGRES_PASSWORD: ${sn}
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${sn} -d ${sn}"]
      interval: 5s
      timeout: 5s
      retries: 10

`
      : "";

  const dbEnv =
    config.database === "postgresql"
      ? `
      POSTGRES_DB: ${sn}
      POSTGRES_USER: ${sn}
      POSTGRES_PASSWORD: ${sn}
      POSTGRES_HOST: db
      POSTGRES_PORT: 5432`
      : "";

  const dbDepends =
    config.database === "postgresql"
      ? `    depends_on:
      db:
        condition: service_healthy
`
      : "";

  const volumes =
    config.database === "postgresql" ? "\nvolumes:\n  postgres_data:\n" : "";

  return `services:
${dbService}  backend:
    build: ./backend
    command: uv run python manage.py runserver 0.0.0.0:8000
    volumes:
      - ./backend:/app
      - /app/.venv
    ports:
      - "8000:8000"
    environment:
      DJANGO_SETTINGS_MODULE: config.settings.development${dbEnv}
${dbDepends}  frontend:
    build: ./frontend
    volumes:
      - ./frontend:/app
      - /app/node_modules
    ports:
      - "5173:5173"
    environment:
      VITE_API_URL: /api
    depends_on:
      - backend
${volumes}`;
}

function buildDockerComposeProd(config: ProjectConfig): string {
  const sn = snakeName(config.name);
  const pgImg = postgresImage(config);
  const dbService =
    config.database === "postgresql"
      ? `  db:
    image: ${pgImg}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: \${POSTGRES_DB:-${sn}}
      POSTGRES_USER: \${POSTGRES_USER:-${sn}}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-${sn}}
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \$\${POSTGRES_USER:-${sn}} -d \$\${POSTGRES_DB:-${sn}}"]
      interval: 5s
      timeout: 5s
      retries: 10
    restart: unless-stopped

`
      : "";

  const dbEnv =
    config.database === "postgresql"
      ? `
      POSTGRES_DB: \${POSTGRES_DB:-${sn}}
      POSTGRES_USER: \${POSTGRES_USER:-${sn}}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:-${sn}}
      POSTGRES_HOST: db
      POSTGRES_PORT: 5432`
      : "";

  const dbDepends =
    config.database === "postgresql"
      ? `    depends_on:
      db:
        condition: service_healthy
`
      : "";

  const volumes =
    config.database === "postgresql" ? "\nvolumes:\n  postgres_data:\n" : "";

  return `services:
${dbService}  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    environment:
      DJANGO_SETTINGS_MODULE: config.settings.production
      DJANGO_SECRET_KEY: \${DJANGO_SECRET_KEY:?DJANGO_SECRET_KEY is required}
      DJANGO_ALLOWED_HOSTS: \${DJANGO_ALLOWED_HOSTS:-localhost,127.0.0.1}
      DJANGO_SECURE_SSL_REDIRECT: \${DJANGO_SECURE_SSL_REDIRECT:-false}
      CORS_ALLOWED_ORIGINS: \${CORS_ALLOWED_ORIGINS:-http://localhost}
      CSRF_TRUSTED_ORIGINS: \${CSRF_TRUSTED_ORIGINS:-http://localhost}${dbEnv}
${dbDepends}    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    depends_on:
      - backend
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      - backend
      - frontend
    restart: unless-stopped
${volumes}`;
}

function buildMakefile(config: ProjectConfig): string {
  const pyRun = config.docker
    ? "docker compose exec backend uv run"
    : "cd backend && uv run";

  const schemaCmd = config.docker
    ? "docker compose exec -T backend uv run python manage.py spectacular --format openapi-json --validate > frontend/openapi.json"
    : "cd backend && uv run python manage.py spectacular --format openapi-json --file ../frontend/openapi.json --validate";

  return `.PHONY: dev build down test migrate makemigrations createsuperuser schema api-types lint format shell logs clean

dev:
${config.docker ? "\tdocker compose up --build" : "\t@echo 'Run backend (cd backend && uv run python manage.py runserver) and frontend (cd frontend && npm run dev)'"}

build:
${config.docker ? "\tdocker compose -f docker-compose.prod.yml up --build" : "\tcd frontend && npm run build"}

down:
${config.docker ? "\tdocker compose down" : "\t@echo 'Docker is not enabled for this project'"}

test:
\t${pyRun} python manage.py test

migrate:
\t${pyRun} python manage.py migrate

makemigrations:
\t${pyRun} python manage.py makemigrations

createsuperuser:
\t${pyRun} python manage.py createsuperuser

schema:
\t${schemaCmd}

api-types: schema
\tcd frontend && npm run generate:types

lint:
\t${pyRun} ruff check .
\t${pyRun} ruff format --check .
\tcd frontend && npm run lint

format:
\t${pyRun} ruff format .
\t${pyRun} ruff check --fix .

shell:
\t${pyRun} python manage.py shell

logs:
${config.docker ? "\tdocker compose logs -f" : "\t@echo 'Docker is not enabled for this project'"}

clean:
${config.docker ? "\tdocker compose down -v" : "\trm -rf frontend/dist frontend/openapi.json backend/staticfiles"}
`;
}

function buildCiWorkflow(config: ProjectConfig): string {
  const pgImg = postgresImage(config);
  const pgService =
    config.database === "postgresql"
      ? `
    services:
      postgres:
        image: ${pgImg}
        env:
          POSTGRES_DB: test_db
          POSTGRES_USER: test_user
          POSTGRES_PASSWORD: test_pass
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -U test_user -d test_db"
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10`
      : "";

  const testEnv =
    config.database === "postgresql"
      ? `
          POSTGRES_HOST: localhost
          POSTGRES_DB: test_db
          POSTGRES_USER: test_user
          POSTGRES_PASSWORD: test_pass`
      : "";

  return `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest${pgService}

    steps:
      - uses: actions/checkout@v4

      - uses: astral-sh/setup-uv@v5
        with:
          enable-cache: true
          cache-dependency-glob: "backend/pyproject.toml"

      - name: Set up Python
        run: uv python install 3.12

      - name: Install backend dependencies
        working-directory: backend
        run: uv sync --group dev

      - name: Lint & format check
        working-directory: backend
        run: |
          uv run ruff check .
          uv run ruff format --check .

      - name: Check migrations & OpenAPI schema
        working-directory: backend
        env:
          DJANGO_SETTINGS_MODULE: config.settings.development${testEnv}
        run: |
          uv run python manage.py makemigrations --check --dry-run
          uv run python manage.py spectacular --format openapi-json --file ../frontend/openapi.json --validate

      - name: Run tests
        working-directory: backend
        env:
          DJANGO_SETTINGS_MODULE: config.settings.development${testEnv}
        run: uv run python manage.py test

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: "22"

      - name: Install frontend dependencies
        working-directory: frontend
        run: npm install

      - name: Lint
        working-directory: frontend
        run: npm run lint

      - name: Typecheck & build
        working-directory: frontend
        run: npm run build
`;
}

function buildAgentsMd(config: ProjectConfig): string {
  const authSection =
    config.auth === "jwt"
      ? `- **Auth Mode (JWT + HttpOnly Refresh Cookie)**:
  - **NEVER store access or refresh tokens in \`localStorage\` or \`sessionStorage\`.**
  - Short-lived access tokens live strictly in memory inside \`frontend/src/api/client.ts\` (\`setAccessToken\`).
  - Refresh tokens are stored in \`HttpOnly\` cookies scoped to \`/api/accounts/\`, rotated & blacklisted on use, and deduplicated across concurrent \`401\` responses by \`refreshPromise\` in \`frontend/src/api/client.ts\`.`
      : `- **Auth Mode (Django Session + CSRF)**:
  - Session cookies authenticate API requests; \`GET /api/accounts/csrf/\` primes the \`csrftoken\` cookie.
  - Keep \`withCredentials: true\` and \`withXSRFToken: true\` in \`frontend/src/api/client.ts\` so mutating requests always include \`X-CSRFToken\`.`;

  const dbSection =
    config.database === "postgresql"
      ? `- **Database**: PostgreSQL 17 via \`psycopg\` v3${config.ai ? " with **`pgvector`** enabled (`apps/core/migrations/0001_enable_pgvector.py` runs `VectorExtension()`, ready for `from pgvector.django import VectorField, CosineDistance`)" : ""}.`
      : `- **Database**: SQLite (\`backend/db.sqlite3\`).`;

  const stylingSection =
    config.styling === "tailwind"
      ? `- **Styling**: Tailwind CSS v4 via \`@tailwindcss/vite\` (\`@import "tailwindcss";\` in \`frontend/src/index.css\`). Do not add legacy Tailwind v3 \`tailwind.config.js\` or \`postcss.config.js\` files.`
      : `- **Styling**: Modern CSS custom properties in \`frontend/src/index.css\`.`;

  return `# AGENTS.md — AI Coding Agent Guide for ${config.name}

This repository was scaffolded with **create-rejango** (Agent-Ready React 19 + Django REST). Follow these rules whenever planning, editing, or verifying changes.

## Stack & Architecture Invariants

- **Backend** (\`backend/\`): Django 5.2+/6.x + Django REST Framework, managed with **\`uv\`** (\`pyproject.toml\`) and linted/formatted with **\`Ruff\`** (line length 100, rules \`E, F, I, UP, B\`).
  - \`config/settings/\` — Split settings: \`base.py\`, \`development.py\`, \`production.py\`.
  - \`apps/accounts/\` — Custom \`User\` model (\`USERNAME_FIELD = "email"\`, no \`username\` column).
  - \`apps/core/\` — \`TimestampedModel\` abstract base model, \`IsOwner\` permission, \`/api/health/\` probe.
- **Frontend** (\`frontend/\`): React 19 + Vite 6 + strict TypeScript (\`noUncheckedIndexedAccess: true\`) + React Router 7 + Axios.
${authSection}
${dbSection}
${stylingSection}

## OpenAPI Contract & Type Sync (Mandatory After API Changes)

Every API endpoint is documented via \`drf-spectacular\` (\`/api/schema/\` and \`/api/docs/\`).
1. Always attach a \`serializer_class\` or \`@extend_schema(request=..., responses=...)\` to every DRF \`APIView\` so schema generation stays warning-free.
2. Whenever you add or change a Django serializer or URL route, regenerate TypeScript types:
   \`\`\`bash
   make api-types
   \`\`\`
   This validates the OpenAPI schema and writes typed definitions to \`frontend/src/types/openapi.d.ts\`.

## Spec-Driven Development (\`specs/\`)

For non-trivial features, read \`specs/README.md\` and draft or update \`specs/<NNN>-<feature>.md\` before writing implementation code across backend and frontend.

## Commands & Verification Checklist

Run all checks before considering any task complete:

\`\`\`bash
# Backend (from backend/)
uv sync --group dev
uv run ruff check .
uv run ruff format --check .
uv run python manage.py makemigrations --check --dry-run
uv run python manage.py test

# Sync OpenAPI -> TypeScript (from repo root)
make api-types

# Frontend (from frontend/)
npm run lint
npm run build
\`\`\`
`;
}

function buildProjectReadme(config: ProjectConfig): string {
  const authLabel =
    config.auth === "jwt"
      ? "JWT (in-memory access token + HttpOnly refresh cookie)"
      : "Django Session + CSRF protection";

  const dbLabel =
    config.database === "postgresql"
      ? `PostgreSQL 17 (Psycopg 3${config.ai ? " + pgvector" : ""})`
      : "SQLite";

  const endpoints =
    config.auth === "jwt"
      ? `| GET | \`/api/health/\` | Service health check |
| GET | \`/api/docs/\` | Interactive Swagger / OpenAPI UI |
| POST | \`/api/accounts/register/\` | Register user + set HttpOnly refresh cookie |
| POST | \`/api/accounts/login/\` | Obtain access token + set HttpOnly refresh cookie |
| POST | \`/api/accounts/token/refresh/\` | Rotate HttpOnly refresh cookie & issue access token |
| POST | \`/api/accounts/logout/\` | Blacklist refresh cookie & sign out |
| GET/PATCH | \`/api/accounts/me/\` | Retrieve or update current user |`
      : `| GET | \`/api/health/\` | Service health check |
| GET | \`/api/docs/\` | Interactive Swagger / OpenAPI UI |
| GET | \`/api/accounts/csrf/\` | Prime CSRF cookie |
| POST | \`/api/accounts/register/\` | Register user & start session |
| POST | \`/api/accounts/login/\` | Authenticate & start session |
| POST | \`/api/accounts/logout/\` | End session |
| GET/PATCH | \`/api/accounts/me/\` | Retrieve or update current user |`;

  const quickstart = config.docker
    ? `\`\`\`bash
docker compose up --build
# In another terminal:
make migrate
\`\`\``
    : `\`\`\`bash
# Backend (requires uv: https://docs.astral.sh/uv/)
cd backend
uv sync --group dev
uv run python manage.py migrate
uv run python manage.py runserver

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
\`\`\``;

  return `# ${config.name}

Scaffolded with [create-rejango](https://github.com/rejango/rejango) — Agent-Ready React 19 + Django REST starter.

## Tech Stack

- **Frontend**: React 19 + Vite 6 + TypeScript${config.styling === "tailwind" ? " + Tailwind CSS v4" : ""}
- **Backend**: Django 5.2+ + Django REST Framework + \`uv\` + \`Ruff\`
- **Auth**: ${authLabel}
- **API Contract**: OpenAPI 3 + Swagger UI (\`drf-spectacular\`) + \`openapi-typescript\` (\`make api-types\`)
- **Database**: ${dbLabel}
- **AI Agent Workflow**: Pre-configured \`AGENTS.md\`, \`CLAUDE.md\`, and Spec-Driven Development (\`specs/\`)
${config.docker ? "- **Infrastructure**: Docker Compose + Nginx + WhiteNoise\n" : ""}
## Quick Start

${quickstart}

- **Frontend**: http://localhost:5173
- **API Docs (Swagger)**: http://localhost:8000/api/docs/
- **Django Admin**: http://localhost:8000/admin/

## Syncing Django OpenAPI -> TypeScript Types

After updating DRF serializers or views, regenerate \`frontend/src/types/openapi.d.ts\`:

\`\`\`bash
make api-types
\`\`\`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
${endpoints}

## License

MIT
`;
}

export interface GenerateOptions {
  cwd?: string;
  silent?: boolean;
}

export async function generateProject(
  config: ProjectConfig,
  options: GenerateOptions = {},
): Promise<string> {
  if (config.ai && config.database === "sqlite") {
    throw new Error('Option "ai" (pgvector) requires PostgreSQL.');
  }

  const targetParent = options.cwd ?? process.cwd();
  const root = join(targetParent, config.name);

  if (existsSync(root) && readdirSync(root).length > 0 && !config.force) {
    throw new Error(
      `Target directory "${config.name}" already exists and is not empty. Pass --force to overwrite.`,
    );
  }

  const spinner = options.silent ? null : ora("Generating project...").start();
  const templatesRoot = resolveTemplatesRoot();

  const replacements: Record<string, string> = {
    __PROJECT_NAME__: config.name,
    __SNAKE_NAME__: snakeName(config.name),
    __YEAR__: String(new Date().getFullYear()),
    __DEV_SECRET_KEY__: `django-insecure-${randomBytes(32).toString("hex")}`,
    __EXTRA_BACKEND_DEPS__: buildExtraBackendDeps(config),
    __SETTINGS_EXTRA_IMPORTS__:
      config.auth === "jwt" ? "from datetime import timedelta\n" : "",
    __AUTH_INSTALLED_APPS__:
      config.auth === "jwt"
        ? '    "rest_framework_simplejwt",\n    "rest_framework_simplejwt.token_blacklist",\n'
        : "",
    __DATABASE_SETTINGS__: buildDatabaseSettings(config),
    __AUTH_REST_SETTINGS__: buildAuthRestSettings(config),
    __AUTH_BADGE_LABEL__:
      config.auth === "jwt" ? "JWT + HttpOnly Refresh Cookie" : "Session + CSRF Active",
  };

  try {
    mkdirSync(root, { recursive: true });

    // 1. Copy base template
    copyTemplateTree(join(templatesRoot, "base"), root, replacements);

    // 2. Overlay auth variant
    copyTemplateTree(
      join(templatesRoot, "extras", `auth-${config.auth}`),
      root,
      replacements,
    );

    // 3. Overlay styling variant
    copyTemplateTree(
      join(templatesRoot, "extras", `styling-${config.styling}`),
      root,
      replacements,
    );

    // 4. Optional pgvector migration for AI-enabled PostgreSQL projects
    if (config.database === "postgresql" && config.ai) {
      writeText(root, "backend/apps/core/migrations/__init__.py", "");
      writeText(
        root,
        "backend/apps/core/migrations/0001_enable_pgvector.py",
        buildPgvectorMigration(),
      );
    }

    // 5. Write variant-specific configuration & AI-agent guidance files
    writeText(root, "AGENTS.md", buildAgentsMd(config));
    writeText(root, "backend/.env.example", buildBackendEnvExample(config));
    writeText(root, "frontend/package.json", buildFrontendPackageJson(config));
    writeText(root, "frontend/vite.config.ts", buildViteConfig(config));
    writeText(root, "Makefile", buildMakefile(config));
    writeText(root, "README.md", buildProjectReadme(config));

    // 6. Optional Docker overlay
    if (config.docker) {
      copyTemplateTree(join(templatesRoot, "extras", "docker"), root, replacements);
      writeText(root, "docker-compose.yml", buildDockerCompose(config));
      writeText(root, "docker-compose.prod.yml", buildDockerComposeProd(config));
    }

    // 7. Optional CI workflow
    if (config.ci === "github") {
      writeText(root, ".github/workflows/ci.yml", buildCiWorkflow(config));
    }

    spinner?.succeed("Project generated!");
    return root;
  } catch (error) {
    spinner?.fail("Failed to generate project");
    throw error;
  }
}
