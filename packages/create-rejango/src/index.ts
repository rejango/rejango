#!/usr/bin/env node

import { readFileSync } from "node:fs";
import chalk from "chalk";
import { formatHelp, parseCliArgs } from "./cli.js";
import { generateProject } from "./generator.js";
import { resolveProjectConfig } from "./prompts.js";

function readVersion(): string {
  const pkgPath = new URL("../../package.json", import.meta.url);
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string };
  return pkg.version;
}

async function main(): Promise<void> {
  try {
    const cliArgs = parseCliArgs(process.argv.slice(2));

    if (cliArgs.version) {
      console.log(readVersion());
      return;
    }

    if (cliArgs.help) {
      console.log(formatHelp());
      return;
    }

    console.log();
    console.log(
      chalk.bold(`  Re${chalk.blue("jango")}`) +
        chalk.gray(" — React 19 + Django full-stack starter"),
    );
    console.log();

    const config = await resolveProjectConfig(cliArgs);
    await generateProject(config);

    console.log();
    console.log(chalk.green.bold("  Done!") + " Your project is ready.");
    console.log();
    console.log(chalk.gray("  Next steps:"));
    console.log();
    console.log(`  ${chalk.cyan("cd")} ${config.name}`);
    if (config.docker) {
      console.log(`  ${chalk.cyan("docker compose up --build")}`);
      console.log(`  ${chalk.cyan("make migrate")}`);
    } else {
      console.log(chalk.gray("  # Backend (with uv):"));
      console.log(`  ${chalk.cyan("cd backend && uv sync --group dev")}`);
      console.log(
        `  ${chalk.cyan("uv run python manage.py migrate && uv run python manage.py runserver")}`,
      );
      console.log(chalk.gray("  # Frontend:"));
      console.log(`  ${chalk.cyan("cd frontend && npm install && npm run dev")}`);
    }
    console.log();
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes("User force closed") ||
        error.name === "ExitPromptError")
    ) {
      console.log(chalk.gray("\n  Cancelled."));
      process.exit(0);
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error(chalk.red("  Error:"), message);
    process.exit(1);
  }
}

void main();
