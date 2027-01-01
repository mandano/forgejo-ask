import path from "node:path";
import FixtureRepository from "../src/forgejo/FixtureRepository";
import ForgejoApi from "../src/forgejo/ForgejoApi";
import GitRemoteUrl from "../src/forgejo/GitRemoteUrl";
import OpenPullRequest from "../src/forgejo/OpenPullRequest";
import CommandRunner from "../src/process/CommandRunner";
import Poll from "../src/process/Poll";
import type RunInfoDto from "../src/run/RunInfoDto";

/** Creates the showcase's repository on the run's Forgejo and opens its PR. Returns the PR's number. */
export default class OpenShowcasePullRequest {
  public static readonly REPOSITORY = "parcel-shop";
  private static readonly BRANCH = "weight-bands";

  public constructor(private readonly _run: RunInfoDto) {}

  public async run(): Promise<number> {
    const user = { name: this._run.user, password: this._run.password };
    const name = OpenShowcasePullRequest.REPOSITORY;
    const branch = OpenShowcasePullRequest.BRANCH;
    const api = new ForgejoApi(fetch, this._run.forgejoOrigin, user);
    await api.createRepository(name);
    const fixtures = path.join(import.meta.dirname, "..", "fixtures", name);
    const workTree = `${this._run.fixtureWorkTree}-${name}`;
    const repository = new FixtureRepository(new CommandRunner(), fixtures, workTree);
    const remote = new GitRemoteUrl().build(this._run.forgejoOrigin, user, name);
    repository.init();
    repository.commit("main", "Add shipping, checkout and returns");
    repository.push(remote, "main");
    repository.branch(branch, "main");
    repository.commit("feature", "Charge shipping by weight band");
    repository.push(remote, branch);
    const open = new OpenPullRequest(api, new Poll(300, 100));
    return open.run({
      repository: name,
      head: branch,
      base: "main",
      title: "Charge shipping by weight band",
      body: "Three weight bands replace the two flat prices. Weights are now in kilograms.",
    });
  }
}
