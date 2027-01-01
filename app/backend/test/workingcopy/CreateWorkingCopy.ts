import { mkdir, realpath, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import GitRunner from "../../src/git/GitRunner";

export type WorkingCopy = { folder: string; outside: string };

/**
 * Builds a developer's working copy below `base` with one commit, and a folder next to it:
 *
 * - tracked: `.gitignore`, `src/a.ts`, `my-file.ts`, the links `link-out` (to `../outside/secret.txt`)
 *   and `link-env` (to `.env`)
 * - ignored: `.env`, `build/out.js`
 * - untracked: `notes.txt`, and `src/a.ts-1-x`, whose name starts like a context line of `src/a.ts`
 *
 * Every file except the tracked code holds `SECRET` in its text, so a leak is easy to spot.
 */
export default class CreateWorkingCopy {
  public static readonly A_TS = "export const a = 1;\nexport const b = a + 1;\n";
  private readonly _git = new GitRunner({
    ...process.env,
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.org",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.org",
  });

  public async run(base: string): Promise<WorkingCopy> {
    const folder = join(base, "demo");
    const outside = join(base, "outside");
    await mkdir(join(folder, "src"), { recursive: true });
    await mkdir(join(folder, "build"));
    await mkdir(outside);
    await writeFile(join(outside, "secret.txt"), "SECRET outside\n");
    await writeFile(join(folder, ".gitignore"), ".env\nbuild/\n");
    await writeFile(join(folder, "src", "a.ts"), CreateWorkingCopy.A_TS);
    await writeFile(join(folder, "my-file.ts"), "export const c = 3;\n");
    await writeFile(join(folder, ".env"), "TOKEN=SECRET\n");
    await writeFile(join(folder, "build", "out.js"), "SECRET build\n");
    await writeFile(join(folder, "notes.txt"), "SECRET notes\n");
    await writeFile(join(folder, "src", "a.ts-1-x"), "SECRET tricky\n");
    await symlink(join("..", "outside", "secret.txt"), join(folder, "link-out"));
    await symlink(".env", join(folder, "link-env"));

    await this._git.run(["init", "--quiet", "--initial-branch=main", folder]);
    await this._git.run(["-C", folder, "add", ".gitignore", "src/a.ts", "my-file.ts", "link-out", "link-env"]);
    await this._git.run(["-C", folder, "commit", "--quiet", "-m", "initial"]);
    return { folder: await realpath(folder), outside: await realpath(outside) };
  }
}
