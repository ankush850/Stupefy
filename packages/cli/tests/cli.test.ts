import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Command, CommanderError } from "commander";
import { describe, expect, it, vi } from "vitest";
import { defaultCommandRegistrars, registerCommands } from "../src/commands/index.js";
import { createProgram, runCli, type CreateProgramOptions } from "../src/index.js";
import { getCliVersion } from "../src/utils/index.js";

function setupCapturedProgram(registrars?: CreateProgramOptions["registrars"]): {
  program: Command;
  stdout: string[];
  stderr: string[];
} {
  const stdout: string[] = [];
  const stderr: string[] = [];

  const program = createProgram(registrars ? { registrars } : undefined);
  program.exitOverride();
  program.configureOutput({
    writeOut: (str) => stdout.push(str),
    writeErr: (str) => stderr.push(str),
  });

  return { program, stdout, stderr };
}

function runAndCatchCommanderError(fn: () => void): CommanderError | undefined {
  try {
    fn();
    return undefined;
  } catch (error: unknown) {
    if (error instanceof CommanderError) {
      return error;
    }
    throw error;
  }
}

describe("@stupefy/cli", () => {
  it("reads the CLI version dynamically from package.json", () => {
    const pkgPath = fileURLToPath(new URL("../package.json", import.meta.url));
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string };

    expect(getCliVersion()).toBe(pkg.version);
    expect(getCliVersion()).toBe("0.1.0");
  });

  it("displays help text for --help and -h with exit code 0", () => {
    for (const flag of ["--help", "-h"]) {
      const { program, stdout, stderr } = setupCapturedProgram();
      const err = runAndCatchCommanderError(() => {
        program.parse([flag], { from: "user" });
      });

      expect(err?.code).toBe("commander.helpDisplayed");
      expect(err?.exitCode).toBe(0);

      const output = stdout.join("");
      expect(output).toContain("Usage: stupefy");
      expect(output).toContain("A modular, Markdown-first static site generator.");
      expect(output).toContain("--version");
      expect(output).toContain("--help");
      expect(stderr).toEqual([]);
    }
  });

  it("displays the package version for --version and -V with exit code 0", () => {
    for (const flag of ["--version", "-V"]) {
      const { program, stdout, stderr } = setupCapturedProgram();
      const err = runAndCatchCommanderError(() => {
        program.parse([flag], { from: "user" });
      });

      expect(err?.code).toBe("commander.version");
      expect(err?.exitCode).toBe(0);
      expect(stdout.join("").trim()).toBe("0.1.0");
      expect(stderr).toEqual([]);
    }
  });

  it("prints a welcome and help message with no arguments and exits cleanly", () => {
    const { program, stdout, stderr } = setupCapturedProgram();

    expect(() => {
      program.parse([], { from: "user" });
    }).not.toThrow();

    const output = stdout.join("");
    expect(output).toContain("Welcome to Stupefy v0.1.0");
    expect(output).toContain("Usage: stupefy");
    expect(stderr).toEqual([]);
  });

  it("fails with a readable error on unknown commands", () => {
    const { program, stderr } = setupCapturedProgram();

    const err = runAndCatchCommanderError(() => {
      program.parse(["nope"], { from: "user" });
    });

    expect(err).toBeInstanceOf(CommanderError);
    expect(err?.exitCode).toBe(1);
    expect(err?.code).toBe("commander.unknownCommand");
    expect(stderr.join("")).toContain("error: unknown command 'nope'");
  });

  it("registers commands modularly via registerCommands without pre-implementing subcommands", () => {
    const defaultProgram = createProgram();
    expect(defaultCommandRegistrars).toEqual([]);
    expect(defaultProgram.commands).toHaveLength(0);

    const actionSpy = vi.fn();
    const registerSample = (cmd: Command): void => {
      cmd
        .command("sample")
        .description("Sample modular command")
        .action(() => {
          actionSpy();
        });
    };

    const standalone = new Command("stupefy");
    registerCommands(standalone, [registerSample]);
    expect(standalone.commands.map((c) => c.name())).toEqual(["sample"]);

    const { program, stdout } = setupCapturedProgram([registerSample]);
    program.parse(["sample"], { from: "user" });
    expect(actionSpy).toHaveBeenCalledTimes(1);

    const helpErr = runAndCatchCommanderError(() => {
      program.parse(["--help"], { from: "user" });
    });
    expect(helpErr?.exitCode).toBe(0);
    expect(stdout.join("")).toContain("sample");
  });

  it("runs via runCli with no arguments and writes welcome and help to stdout", async () => {
    const chunks: string[] = [];
    const stdoutSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation((chunk: string | Uint8Array) => {
        chunks.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8"));
        return true;
      });

    try {
      await runCli(["node", "stupefy"]);
    } finally {
      stdoutSpy.mockRestore();
    }

    const output = chunks.join("");
    expect(output).toContain("Welcome to Stupefy v0.1.0");
    expect(output).toContain("Usage: stupefy");
  });
});
