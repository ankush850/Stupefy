import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Reads and returns the package version from `packages/cli/package.json`.
 *
 * @returns The semantic version string declared in `package.json`.
 */
export function getCliVersion(): string {
  const pkgPath = fileURLToPath(new URL("../../package.json", import.meta.url));
  const raw = readFileSync(pkgPath, "utf8");
  const parsed: unknown = JSON.parse(raw);

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("version" in parsed) ||
    typeof parsed.version !== "string" ||
    parsed.version.length === 0
  ) {
    throw new Error(`Invalid or missing "version" field in ${pkgPath}`);
  }

  return parsed.version;
}
