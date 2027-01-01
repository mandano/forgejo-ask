import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Runs `build.ts` from the given folder, as a user might, and returns the file it built. */
export default class BuildUserscript {
  private static readonly _script = path.join(import.meta.dirname, "..", "build.ts");

  /** `matches` is the value of `FORGEJO_ASK_MATCH`; without it the variable is unset. */
  public run(workingDirectory: string, matches?: string): string {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-userscript-");
    const folder = fs.mkdtempSync(prefix);
    try {
      return this.build(workingDirectory, folder, matches);
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }

  private build(workingDirectory: string, folder: string, matches: string | undefined): string {
    const outfile = path.join(folder, "forgejo-ask.user.js");
    const env: NodeJS.ProcessEnv = { ...process.env, FORGEJO_ASK_OUTFILE: outfile };
    delete env.FORGEJO_ASK_MATCH;
    if (matches !== undefined) {
      env.FORGEJO_ASK_MATCH = matches;
    }

    // Set by `node --test`; the build isn't a test file.
    delete env.NODE_TEST_CONTEXT;
    execFileSync(process.execPath, ["--import", "tsx", BuildUserscript._script], { cwd: workingDirectory, env, stdio: "pipe" });
    return fs.readFileSync(outfile, "utf8");
  }
}
