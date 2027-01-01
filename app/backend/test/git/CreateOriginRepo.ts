import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import GitRunner from "../../src/git/GitRunner";

/**
 * Builds a bare "Forgejo" repository `spike/demo` below `root`, with one commit published as
 * `refs/pull/1/head`. Resolves with that commit's sha. Clone it from `file://{root}`.
 */
export default class CreateOriginRepo {
  private readonly _git = new GitRunner({
    ...process.env,
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.org",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.org",
  });

  public async run(root: string, content = "export const a = 1;\n"): Promise<string> {
    const bare = join(root, "spike", "demo.git");
    const work = join(root, "work");
    await this._git.run(["init", "--quiet", "--bare", bare]);
    await this._git.run(["init", "--quiet", work]);
    await writeFile(join(work, "a.ts"), content);
    await this._git.run(["-C", work, "add", "a.ts"]);
    await this._git.run(["-C", work, "commit", "--quiet", "-m", "pr head"]);
    await this._git.run(["-C", work, "push", "--quiet", bare, "HEAD:refs/pull/1/head"]);
    return this._git.run(["-C", work, "rev-parse", "HEAD"]);
  }

  /**
   * Pushes a commit on top of the PR head to a branch and deletes the branch again, so no ref names
   * the commit, as after a force push. Call it after `run`. Resolves with the commit's sha.
   */
  public async addUnnamedCommit(root: string, content = "export const a = 3;\n"): Promise<string> {
    const bare = join(root, "spike", "demo.git");
    const work = join(root, "work");
    await writeFile(join(work, "a.ts"), content);
    await this._git.run(["-C", work, "commit", "--quiet", "-am", "unnamed"]);
    await this._git.run(["-C", work, "push", "--quiet", bare, "HEAD:refs/heads/gone"]);
    await this._git.run(["-C", work, "push", "--quiet", bare, ":refs/heads/gone"]);
    return this._git.run(["-C", work, "rev-parse", "HEAD"]);
  }
}
