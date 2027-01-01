import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import GitRunner from "../../src/git/GitRunner";

/**
 * Describes a working copy as text, to show that nothing touched it: its refs, `git status`
 * (without letting status refresh the index) and every entry below `.git` with its modification
 * time and size.
 */
export default class CreateRepoSnapshot {
  private readonly _git = new GitRunner({ ...process.env, GIT_OPTIONAL_LOCKS: "0" });

  public async run(folder: string): Promise<string> {
    const refs = await this._git.run(["-C", folder, "for-each-ref"]);
    const status = await this._git.run(["-C", folder, "status", "--porcelain"]);
    const gitDir = join(folder, ".git");
    const entries = await readdir(gitDir, { recursive: true });
    entries.sort();
    const lines = [refs, status];
    for (const entry of entries) {
      const info = await stat(join(gitDir, entry));
      lines.push(`${entry} ${info.mtimeMs} ${info.size}`);
    }

    const root = await stat(gitDir);
    lines.push(`.git ${root.mtimeMs}`);
    return lines.join("\n");
  }
}
