export type AuthOption = "jwt" | "session";
export type DatabaseOption = "postgresql" | "sqlite";
export type StylingOption = "tailwind" | "css";
export type CiOption = "github" | "none";

export interface ProjectConfig {
  name: string;
  auth: AuthOption;
  database: DatabaseOption;
  ai: boolean;
  styling: StylingOption;
  docker: boolean;
  ci: CiOption;
  force?: boolean;
}

export interface ParsedCliArgs {
  name?: string;
  auth?: AuthOption;
  database?: DatabaseOption;
  ai?: boolean;
  styling?: StylingOption;
  docker?: boolean;
  ci?: CiOption;
  yes: boolean;
  force: boolean;
  help: boolean;
  version: boolean;
}

export const DEFAULT_CONFIG: Omit<ProjectConfig, "name"> = {
  auth: "jwt",
  database: "postgresql",
  ai: false,
  styling: "tailwind",
  docker: true,
  ci: "github",
};

export function validateProjectName(value: string): true | string {
  if (!value) {
    return "Project name cannot be empty";
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(value)) {
    return "Use lowercase letters, numbers, and hyphens only (must start with a letter or number)";
  }
  return true;
}

export function parseCliArgs(argv: string[]): ParsedCliArgs {
  const parsed: ParsedCliArgs = {
    yes: false,
    force: false,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg) continue;

    if (arg === "-h" || arg === "--help") {
      parsed.help = true;
    } else if (arg === "-v" || arg === "--version") {
      parsed.version = true;
    } else if (arg === "-y" || arg === "--yes") {
      parsed.yes = true;
    } else if (arg === "-f" || arg === "--force") {
      parsed.force = true;
    } else if (arg === "--docker") {
      parsed.docker = true;
    } else if (arg === "--no-docker") {
      parsed.docker = false;
    } else if (arg === "--ai") {
      parsed.ai = true;
    } else if (arg === "--no-ai") {
      parsed.ai = false;
    } else if (arg === "--name") {
      const val = argv[++i];
      if (!val) throw new Error("Missing value for --name");
      parsed.name = val;
    } else if (arg === "--auth") {
      const val = argv[++i];
      if (val !== "jwt" && val !== "session") {
        throw new Error(`Invalid --auth "${val ?? ""}". Expected "jwt" or "session".`);
      }
      parsed.auth = val;
    } else if (arg === "--db" || arg === "--database") {
      const val = argv[++i];
      if (val === "postgresql" || val === "postgres") {
        parsed.database = "postgresql";
      } else if (val === "sqlite") {
        parsed.database = "sqlite";
      } else {
        throw new Error(
          `Invalid --db "${val ?? ""}". Expected "postgresql" (or "postgres") or "sqlite".`,
        );
      }
    } else if (arg === "--styling") {
      const val = argv[++i];
      if (val !== "tailwind" && val !== "css") {
        throw new Error(`Invalid --styling "${val ?? ""}". Expected "tailwind" or "css".`);
      }
      parsed.styling = val;
    } else if (arg === "--ci") {
      const val = argv[++i];
      if (val !== "github" && val !== "none") {
        throw new Error(`Invalid --ci "${val ?? ""}". Expected "github" or "none".`);
      }
      parsed.ci = val;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option "${arg}". Run with --help for usage.`);
    } else if (!parsed.name) {
      parsed.name = arg;
    } else {
      throw new Error(`Unexpected argument "${arg}".`);
    }
  }

  if (parsed.name !== undefined) {
    const check = validateProjectName(parsed.name);
    if (check !== true) {
      throw new Error(`Invalid project name "${parsed.name}": ${check}`);
    }
  }

  if (parsed.ai === true && parsed.database === "sqlite") {
    throw new Error('Option --ai (pgvector) requires PostgreSQL (--db postgresql).');
  }

  return parsed;
}

export function formatHelp(): string {
  return `Usage:
  npx create-rejango [project-name] [options]

Options:
  --auth <jwt|session>           Authentication mode (default: jwt)
  --db <postgresql|sqlite>       Database engine (default: postgresql)
  --ai / --no-ai                 Include pgvector & AI-ready Postgres setup (default: --no-ai)
  --styling <tailwind|css>       Frontend styling (default: tailwind)
  --docker / --no-docker         Include Docker & Compose setup (default: --docker)
  --ci <github|none>             CI workflow template (default: github)
  -y, --yes                      Use defaults for any unspecified options
  -f, --force                    Allow generating into a non-empty directory
  -v, --version                  Output CLI version
  -h, --help                     Display this help message

Examples:
  npx create-rejango my-app
  npx create-rejango my-app --yes
  npx create-rejango my-ai-app --ai --yes
  npx create-rejango my-app --auth session --db sqlite --styling css --no-docker
`;
}
