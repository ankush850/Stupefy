import type { Command } from "commander";

/** Function that attaches one or more subcommands to a Commander program. */
export type CommandRegistrar = (program: Command) => void;

/**
 * Built-in command registrars for the Stupefy CLI.
 * Subcommands (`init`, `build`, `dev`) will be registered here as they are implemented.
 */
export const defaultCommandRegistrars: readonly CommandRegistrar[] = [];

/**
 * Registers modular CLI commands on the root Commander program.
 *
 * @param program - Root Commander instance to configure.
 * @param registrars - Command registrars to run; defaults to {@link defaultCommandRegistrars}.
 */
export function registerCommands(
  program: Command,
  registrars: readonly CommandRegistrar[] = defaultCommandRegistrars,
): void {
  for (const register of registrars) {
    register(program);
  }
}
