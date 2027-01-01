import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type GitAuth from "./GitAuth";
import type GitRunnerInterface from "./GitRunnerInterface";

/** Asks Forgejo for a PR's head commit (`git ls-remote`) without fetching or storing anything. */
export default class PullHeadLookup {
  private static readonly SHA = /^[0-9a-f]{40,64}$/;

  public constructor(
    private readonly _git: GitRunnerInterface,
    private readonly _auth: GitAuth,
    private readonly _instances: ForgejoInstances,
  ) {}

  /** The sha of `refs/pull/N/head`; `undefined` when Forgejo can't be asked or has no such PR. `repo` is the repository's key. */
  public async sha(repo: string, pr: number): Promise<string | undefined> {
    const url = this._instances.cloneUrl(repo);
    const env = this._auth.env();
    const output = await this.tryList(url, pr, env);
    const sha = output.split(/\s/)[0] ?? "";
    return PullHeadLookup.SHA.test(sha) ? sha : undefined;
  }

  private async tryList(url: string, pr: number, env: Record<string, string>): Promise<string> {
    try {
      return await this._git.run(["ls-remote", url, `refs/pull/${pr}/head`], env);
    } catch {
      return "";
    }
  }
}
