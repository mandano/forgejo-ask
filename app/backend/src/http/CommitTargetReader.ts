import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import type CommitShaPolicy from "./CommitShaPolicy";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";
import type TargetReaderInterface from "./TargetReaderInterface";

/** Reads `target` of a commit question: `{ kind: "commit", sha, title, message }`. */
export default class CommitTargetReader implements TargetReaderInterface {
  public constructor(
    private readonly _fields: JsonFields,
    private readonly _shas: CommitShaPolicy,
  ) {}

  public read(value: object): CommitTargetDto {
    const sha = this._fields.string(value, "sha", "target.sha");
    if (!this._shas.isValid(sha)) {
      throw new InvalidFieldError("target.sha must be a full commit sha (40 or 64 lowercase hex digits)");
    }

    return {
      kind: "commit",
      sha,
      title: this._fields.string(value, "title", "target.title"),
      message: this._fields.string(value, "message", "target.message"),
    };
  }
}
