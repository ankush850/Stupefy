#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import { registerCommands, type CommandRegistrar } from "./commands/index.js";
import { getCliVersion } from "./utils/index.js";

/** Options for configuring a Stupefy CLI program instance. */
export interface CreateProgramOptions {
  /** Custom command registrars to apply instead of the default set. */
  registrars?: readonly CommandRegistrar[];
}

/**
 * Creates and configures the root Stupefy Commander program.
 *
 * @param options - Optional program configuration for modular command registration.
 * @returns Configured Commander {@link Command} instance.
 */
export function createProgram(options: CreateProgramOptions = {}): Command {
  const version = getCliVersion();
  const program = new Command();

  program
    .name("stupefy")
    .description("A modular, Markdown-first static site generator.")
    .version(version)
    .allowExcessArguments(true)
    .showHelpAfterError("(Run 'stupefy --help' for usage information.)");

  registerCommands(program, options.registrars);

  program.action((_opts: Record<string, unknown>, command: Command) => {
    const [unknownCommand] = command.args;
    if (unknownCommand !== undefined) {
      command.error(`error: unknown command '${unknownCommand}'`, {
        exitCode: 1,
        code: "commander.unknownCommand",
      });
    }

    const writeOut =
      command.configureOutput().writeOut ??
      ((text: string) => {
        process.stdout.write(text);
      });

    writeOut(`Welcome to Stupefy v${version} — Write in Markdown. Publish beautifully.\n\n`);
    command.outputHelp();
  });

  return program;
}

/**
 * Parses CLI arguments and executes the configured Stupefy program.
 *
 * @param argv - Process argument vector to parse.
 * @returns The parsed root {@link Command} instance.
 */
export async function runCli(argv: readonly string[] = process.argv): Promise<Command> {
  const program = createProgram();
  return program.parseAsync(argv);
}

function isExecutedDirectly(): boolean {
  const entryPath = process.argv[1];
  if (!entryPath) {
    return false;
  }

  try {
    return realpathSync(entryPath) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  runCli().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`error: ${message}\n`);
    process.exitCode = 1;
  });
}
