import type Poll from "../process/Poll";
import type AnchoringPullRequestDto from "./AnchoringPullRequestDto";
import type FixtureRepository from "./FixtureRepository";
import type ForgejoApi from "./ForgejoApi";

/**
 * Force-pushes a commit to a PR's head branch and waits until the PR shows it. Forgejo moves the
 * PR's own ref after a push asynchronously, and "Files changed" and the `.diff` are read from that
 * ref, so a page opened right after the push could still show the old version.
 */
export default class PushPullRequestHead {
  public constructor(
    private readonly _repository: FixtureRepository,
    private readonly _api: ForgejoApi,
    private readonly _poll: Poll,
    private readonly _remote: string,
    private readonly _repositoryName: string,
  ) {}

  public async run(pullRequest: AnchoringPullRequestDto, commit: string): Promise<void> {
    this._repository.forcePush(this._remote, commit, pullRequest.branch);
    const api = this._api;
    const repositoryName = this._repositoryName;
    await this._poll.until(`PR #${pullRequest.number} at ${commit}`, async function () {
      const patch = await api.pullRequestPatch(repositoryName, pullRequest.number);
      return patch.includes(`From ${commit} `);
    });
  }
}
