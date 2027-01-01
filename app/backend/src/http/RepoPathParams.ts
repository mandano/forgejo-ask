import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type ReportedOriginPolicy from "./ReportedOriginPolicy";
import type RepoNamePolicy from "./RepoNamePolicy";
import type RepoResultDto from "./RepoResultDto";

/** Reads the repository of a `/v1/repos/:owner/:name/…?origin=…` route. */
export default class RepoPathParams {
  public constructor(
    private readonly _repoNames: RepoNamePolicy,
    private readonly _origins: ReportedOriginPolicy,
    private readonly _instances: ForgejoInstances,
  ) {}

  /** The repository's key, or why the request names none. */
  public repo(params: ReadonlyMap<string, string>, requestUrl: string | undefined): RepoResultDto {
    const name = this.name(params);
    if (name === undefined) {
      return { valid: false, error: "repo must be owner/name" };
    }

    const url = new URL(requestUrl ?? "/", "http://127.0.0.1");
    const reported = url.searchParams.get(AskProtocol.ORIGIN_PARAM);
    const result = this._origins.check(reported);
    if (!result.valid) {
      return result;
    }

    const repo = this._instances.keyOf(result.origin, name);
    return { valid: true, repo };
  }

  private name(params: ReadonlyMap<string, string>): string | undefined {
    const owner = params.get("owner");
    const name = params.get("name");
    if (owner === undefined || name === undefined) {
      return undefined;
    }

    const repo = `${owner}/${name}`;
    return this._repoNames.isValid(repo) ? repo : undefined;
  }
}
