import type Poll from "../process/Poll";
import type ForgejoApi from "./ForgejoApi";
import type PullRequestRequestDto from "./PullRequestRequestDto";

/** Opens a PR right after its branch was pushed, retrying while Forgejo hasn't recorded the branch. */
export default class OpenPullRequest {
  public constructor(
    private readonly _api: ForgejoApi,
    private readonly _poll: Poll,
  ) {}

  public async run(request: PullRequestRequestDto): Promise<number> {
    let opened: number | undefined;
    const api = this._api;
    await this._poll.until(`the PR from ${request.head}`, async function () {
      opened = await api.tryOpenPullRequest(request);
      return opened !== undefined;
    });
    if (opened === undefined) {
      throw new Error(`The PR from ${request.head} was not opened`);
    }

    return opened;
  }
}
