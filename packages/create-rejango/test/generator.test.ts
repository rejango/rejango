import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { parseCliArgs, type ProjectConfig } from "../src/cli.js";
import { generateProject } from "../src/generator.js";

function collectAllFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...collectAllFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe("parseCliArgs", () => {
  it("parses positional name and non-interactive flags including --ai", () => {
    const args = parseCliArgs([
      "demo-app",
      "--auth",
      "jwt",
      "--db",
      "postgres",
      "--ai",
      "--styling",
      "css",
      "--no-docker",
      "--ci",
      "none",
      "--yes",
    ]);
    assert.equal(args.name, "demo-app");
    assert.equal(args.auth, "jwt");
    assert.equal(args.database, "postgresql");
    assert.equal(args.ai, true);
    assert.equal(args.styling, "css");
    assert.equal(args.docker, false);
    assert.equal(args.ci, "none");
    assert.equal(args.yes, true);
  });

  it("rejects --ai combined with --db sqlite", () => {
    assert.throws(
      () => parseCliArgs(["demo-app", "--db", "sqlite", "--ai"]),
      /requires PostgreSQL/,
    );
  });

  it("rejects invalid project names", () => {
    assert.throws(() => parseCliArgs(["Invalid_Name"]), /Invalid project name/);
  });
});

describe("generateProject", () => {
  const variants: ProjectConfig[] = [
    {
      name: "jwt-pg-ai-tw-docker",
      auth: "jwt",
      database: "postgresql",
      ai: true,
      styling: "tailwind",
      docker: true,
      ci: "github",
    },
    {
      name: "session-sqlite-css-local",
      auth: "session",
      database: "sqlite",
      ai: false,
      styling: "css",
      docker: false,
      ci: "none",
    },
    {
      name: "jwt-sqlite-css-docker",
      auth: "jwt",
      database: "sqlite",
      ai: false,
      styling: "css",
      docker: true,
      ci: "github",
    },
    {
      name: "session-pg-tw-local",
      auth: "session",
      database: "postgresql",
      ai: false,
      styling: "tailwind",
      docker: false,
      ci: "github",
    },
  ];

  for (const variant of variants) {
    it(`generates valid files with zero leftover tokens for ${variant.name}`, async () => {
      const tempRoot = mkdtempSync(join(tmpdir(), "rejango-test-"));
      try {
        const projectDir = await generateProject(variant, {
          cwd: tempRoot,
          silent: true,
        });

        // Core & Agent-Ready files must exist
        assert.ok(existsSync(join(projectDir, ".gitignore")));
        assert.ok(existsSync(join(projectDir, "AGENTS.md")));
        assert.ok(existsSync(join(projectDir, "CLAUDE.md")));
        assert.ok(existsSync(join(projectDir, "specs/README.md")));
        assert.ok(existsSync(join(projectDir, "frontend/src/types/openapi.d.ts")));
        assert.ok(existsSync(join(projectDir, "backend/.env.example")));
        assert.ok(existsSync(join(projectDir, "frontend/.env.example")));
        assert.ok(
          existsSync(
            join(projectDir, "backend/apps/accounts/migrations/0001_initial.py"),
          ),
        );

        // pgvector migration & image check
        assert.equal(
          existsSync(
            join(projectDir, "backend/apps/core/migrations/0001_enable_pgvector.py"),
          ),
          variant.ai,
        );
        if (variant.docker && variant.database === "postgresql") {
          const compose = readFileSync(join(projectDir, "docker-compose.yml"), "utf8");
          assert.ok(
            compose.includes(
              variant.ai ? "pgvector/pgvector:pg17" : "postgres:17-alpine",
            ),
          );
        }

        // Docker conditional check
        assert.equal(
          existsSync(join(projectDir, "docker-compose.yml")),
          variant.docker,
        );
        assert.equal(
          existsSync(join(projectDir, "nginx/default.conf")),
          variant.docker,
        );

        // CI conditional check
        assert.equal(
          existsSync(join(projectDir, ".github/workflows/ci.yml")),
          variant.ci === "github",
        );

        // Frontend package.json must include openapi-typescript & optional tailwind
        const pkgJson = JSON.parse(
          readFileSync(join(projectDir, "frontend/package.json"), "utf8"),
        ) as {
          scripts: Record<string, string>;
          devDependencies: Record<string, string>;
        };
        assert.ok(Boolean(pkgJson.devDependencies["openapi-typescript"]));
        assert.ok(Boolean(pkgJson.scripts["generate:types"]));
        assert.equal(
          Boolean(pkgJson.devDependencies["tailwindcss"]),
          variant.styling === "tailwind",
        );

        // No unreplaced template placeholders (__FOO__) anywhere
        const placeholderRegex = /__[A-Z0-9_]+__/g;
        for (const file of collectAllFiles(projectDir)) {
          const content = readFileSync(file, "utf8");
          const matches = content.match(placeholderRegex) ?? [];
          assert.deepEqual(
            matches,
            [],
            `Unreplaced placeholder(s) ${matches.join(", ")} in ${file}`,
          );
        }
      } finally {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    });
  }

  it("refuses to overwrite a non-empty directory without --force", async () => {
    const tempRoot = mkdtempSync(join(tmpdir(), "rejango-conflict-"));
    try {
      const existing = join(tempRoot, "existing-app");
      writeFileSync(join(tempRoot, "marker"), "ok");
      await generateProject(
        {
          name: "existing-app",
          auth: "jwt",
          database: "sqlite",
          ai: false,
          styling: "tailwind",
          docker: false,
          ci: "none",
        },
        { cwd: tempRoot, silent: true },
      );
      assert.ok(existsSync(existing));

      await assert.rejects(
        () =>
          generateProject(
            {
              name: "existing-app",
              auth: "jwt",
              database: "sqlite",
              ai: false,
              styling: "tailwind",
              docker: false,
              ci: "none",
            },
            { cwd: tempRoot, silent: true },
          ),
        /already exists and is not empty/,
      );
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
