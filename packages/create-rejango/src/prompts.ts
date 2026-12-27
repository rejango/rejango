import { confirm, input, select } from "@inquirer/prompts";
import {
  DEFAULT_CONFIG,
  type ParsedCliArgs,
  type ProjectConfig,
  validateProjectName,
} from "./cli.js";

export async function resolveProjectConfig(args: ParsedCliArgs): Promise<ProjectConfig> {
  if (args.yes) {
    const database = args.database ?? DEFAULT_CONFIG.database;
    const ai = args.ai ?? DEFAULT_CONFIG.ai;
    if (ai && database === "sqlite") {
      throw new Error('Option --ai (pgvector) requires PostgreSQL (--db postgresql).');
    }
    return {
      name: args.name ?? "my-rejango-app",
      auth: args.auth ?? DEFAULT_CONFIG.auth,
      database,
      ai,
      styling: args.styling ?? DEFAULT_CONFIG.styling,
      docker: args.docker ?? DEFAULT_CONFIG.docker,
      ci: args.ci ?? DEFAULT_CONFIG.ci,
      force: args.force,
    };
  }

  const name =
    args.name ??
    (await input({
      message: "Project name:",
      default: "my-rejango-app",
      validate: (v: string) => validateProjectName(v),
    }));

  const auth =
    args.auth ??
    (await select({
      message: "Authentication:",
      choices: [
        { name: "JWT with HttpOnly refresh cookies (recommended)", value: "jwt" as const },
        { name: "Django Session + CSRF", value: "session" as const },
      ],
    }));

  const database =
    args.database ??
    (await select({
      message: "Database:",
      choices: [
        { name: "PostgreSQL 17 (recommended)", value: "postgresql" as const },
        { name: "SQLite (local / lightweight)", value: "sqlite" as const },
      ],
    }));

  let ai = false;
  if (database === "postgresql") {
    ai =
      args.ai ??
      (await confirm({
        message: "Enable AI / pgvector support (VectorExtension + Django VectorField)?",
        default: false,
      }));
  } else if (args.ai === true) {
    throw new Error('Option --ai (pgvector) requires PostgreSQL (--db postgresql).');
  }

  const styling =
    args.styling ??
    (await select({
      message: "Styling:",
      choices: [
        { name: "Tailwind CSS v4 (recommended)", value: "tailwind" as const },
        { name: "Modern Plain CSS", value: "css" as const },
      ],
    }));

  const docker =
    args.docker ??
    (await confirm({
      message: "Include Docker & Nginx production setup?",
      default: true,
    }));

  const ci =
    args.ci ??
    (await select({
      message: "CI/CD:",
      choices: [
        { name: "GitHub Actions (uv + Ruff + Vite)", value: "github" as const },
        { name: "None", value: "none" as const },
      ],
    }));

  return { name, auth, database, ai, styling, docker, ci, force: args.force };
}
