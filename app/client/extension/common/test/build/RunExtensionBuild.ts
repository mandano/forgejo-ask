import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Runs a browser folder's `build.ts` from the given folder and returns the files it wrote, by name. */
export default class RunExtensionBuild {
  public constructor(private readonly _script: string) {}

  public run(workingDirectory: string): Map<string, string> {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-extension-");
    const folder = fs.mkdtempSync(prefix);
    try {
      return this.build(workingDirectory, folder);
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }

  private build(workingDirectory: string, folder: string): Map<string, string> {
    const env: NodeJS.ProcessEnv = { ...process.env, FORGEJO_ASK_OUTDIR: folder };
    // Set by `node --test`; the build isn't a test file.
    delete env.NODE_TEST_CONTEXT;
    execFileSync(process.execPath, ["--import", "tsx", this._script], { cwd: workingDirectory, env, stdio: "pipe" });
    const files = new Map<string, string>();
    for (const name of fs.readdirSync(folder)) {
      const file = path.join(folder, name);
      const content = fs.readFileSync(file, "base64");
      files.set(name, content);
    }

    return files;
  }
}
