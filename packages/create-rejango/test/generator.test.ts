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
  it("parses positional name and non-interactive flags", () => {
    const args = parseCliArgs([
      "demo-app",
      "--auth",
      "session",
      "--db",
      "postgres",
      "--styling",
      "css",
      "--no-docker",
      "--ci",
      "none",
      "--yes",
    ]);
    assert.equal(args.name, "demo-app");
    assert.equal(args.auth, "session");
    assert.equal(args.database, "postgresql");
    assert.equal(args.styling, "css");
    assert.equal(args.docker, false);
    assert.equal(args.ci, "none");
    assert.equal(args.yes, true);
  });

  it("rejects invalid project names", () => {
    assert.throws(() => parseCliArgs(["Invalid_Name"]), /Invalid project name/);
  });
});

describe("generateProject", () => {
  const variants: ProjectConfig[] = [
    {
      name: "jwt-pg-tw-docker",
      auth: "jwt",
      database: "postgresql",
      styling: "tailwind",
      docker: true,
      ci: "github",
    },
    {
      name: "session-sqlite-css-local",
      auth: "session",
      database: "sqlite",
      styling: "css",
      docker: false,
      ci: "none",
    },
    {
      name: "jwt-sqlite-css-docker",
      auth: "jwt",
      database: "sqlite",
      styling: "css",
      docker: true,
      ci: "github",
    },
    {
      name: "session-pg-tw-local",
      auth: "session",
      database: "postgresql",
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

        // Core files & migrations must exist
        assert.ok(existsSync(join(projectDir, ".gitignore")));
        assert.ok(existsSync(join(projectDir, "backend/.env.example")));
        assert.ok(existsSync(join(projectDir, "frontend/.env.example")));
        assert.ok(
          existsSync(
            join(projectDir, "backend/apps/accounts/migrations/0001_initial.py"),
          ),
        );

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

        // Frontend package.json must parse as valid JSON
        const pkgJson = JSON.parse(
          readFileSync(join(projectDir, "frontend/package.json"), "utf8"),
        ) as { devDependencies: Record<string, string> };
        assert.equal(
          Boolean(pkgJson.devDependencies["tailwindcss"]),
          variant.styling === "tailwind",
        );

        // No unreplaced template placeholders (__FOO__) anywhere
        const placeholderRegex = /__[A-Z0-9_]+__/g;
        for (const file of collectAllFiles(projectDir)) {
          // Allow Python dunder tokens (__init__, __name__, __file__, __str__)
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
