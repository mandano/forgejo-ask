import type ForgejoInstances from "../forgejo/ForgejoInstances";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";
import type ReportedOriginPolicy from "./ReportedOriginPolicy";
import type RepoNamePolicy from "./RepoNamePolicy";

/** Reads `repo` and `origin` of a question's body as the repository's key (`ForgejoInstances.keyOf`). */
export default class RepoFieldReader {
  public constructor(
    private readonly _repoNames: RepoNamePolicy,
    private readonly _origins: ReportedOriginPolicy,
    private readonly _instances: ForgejoInstances,
    private readonly _fields: JsonFields,
  ) {}

  public read(body: object): string {
    const name = this._fields.string(body, "repo");
    if (!this._repoNames.isValid(name)) {
      throw new InvalidFieldError("repo must be owner/name");
    }

    const reported: unknown = Reflect.get(body, "origin");
    const result = this._origins.check(reported);
    if (!result.valid) {
      throw new InvalidFieldError(result.error);
    }

    return this._instances.keyOf(result.origin, name);
  }
}
