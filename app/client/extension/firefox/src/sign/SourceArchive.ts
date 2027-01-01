import { execFileSync } from "node:child_process";
import type BuildInstructions from "./BuildInstructions";

/**
 * Writes the source code Mozilla asks for with bundled extensions: the committed files the build
 * needs and how to run it. `git archive` leaves out what `.gitattributes` marks as internal.
 */
export default class SourceArchive {
  public static readonly INSTRUCTIONS_FILE = "BUILD.md";
  /** `npm ci` checks the lockfile against every workspace, so the backend's manifest is needed too. */
  private static readonly PATHS: readonly string[] = [
    ".npmrc",
    ".nvmrc",
    "LICENSE",
    "LICENSE-EXCEPTION.md",
    "THIRD-PARTY-NOTICES.md",
    "app/backend/package.json",
    "app/client",
    "app/shared",
    "package-lock.json",
    "package.json",
    "tsconfig.json",
  ];

  public constructor(
    private readonly _root: string,
    private readonly _instructions: BuildInstructions,
  ) {}

  /** The archive holds committed files only, so with uncommitted ones it wouldn't match the built extension. */
  public requireCommitted(): void {
    const args = ["status", "--porcelain", "--", ...SourceArchive.PATHS];
    const changes = execFileSync("git", args, { cwd: this._root, encoding: "utf8" });
    if (changes !== "") {
      throw new Error(`Commit these changes first, or the source code sent along won't match:\n${changes}`);
    }
  }

  public run(file: string, version: string): void {
    const instructions = this._instructions.run(version);
    const virtualFile = `--add-virtual-file=${SourceArchive.INSTRUCTIONS_FILE}:${instructions}`;
    const args = ["archive", "--format=zip", `--output=${file}`, virtualFile, "HEAD", "--", ...SourceArchive.PATHS];
    execFileSync("git", args, { cwd: this._root, stdio: ["ignore", "ignore", "inherit"] });
  }
}
