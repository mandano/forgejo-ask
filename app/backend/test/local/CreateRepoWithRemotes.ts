import GitRunner from "../../src/git/GitRunner";

/** Initialises an empty repository in `folder` with the given remotes (name → URL). */
export default class CreateRepoWithRemotes {
  private readonly _git = new GitRunner(process.env);

  public async run(folder: string, remotes: Record<string, string> = {}): Promise<void> {
    await this._git.run(["init", "--quiet", folder]);
    for (const [name, url] of Object.entries(remotes)) {
      await this._git.run(["-C", folder, "remote", "add", name, url]);
    }
  }
}
