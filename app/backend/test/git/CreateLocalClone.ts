import { join } from "node:path";
import GitRunner from "../../src/git/GitRunner";

/**
 * Builds a working copy in `folder` that has the PR head of the origin from `CreateOriginRepo`
 * checked out as `main`, the way a developer's clone would. Its `origin` remote points at
 * `remoteUrl`, which need not be reachable.
 */
export default class CreateLocalClone {
  public static readonly REMOTE_URL = "http://localhost:3000/spike/demo.git";
  private readonly _git = new GitRunner(process.env);

  public async run(originDir: string, folder: string, remoteUrl = CreateLocalClone.REMOTE_URL): Promise<void> {
    const source = join(originDir, "spike", "demo.git");
    await this._git.run(["init", "--quiet", "--initial-branch=main", folder]);
    await this._git.run(["-C", folder, "fetch", "--quiet", source, "refs/pull/1/head"]);
    await this._git.run(["-C", folder, "reset", "--quiet", "--hard", "FETCH_HEAD"]);
    await this._git.run(["-C", folder, "remote", "add", "origin", remoteUrl]);
  }
}
