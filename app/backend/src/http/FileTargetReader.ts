import type FileTargetDto from "@forgejo-ask/shared/FileTargetDto";
import type FileTextDto from "@forgejo-ask/shared/FileTextDto";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import type RefKind from "@forgejo-ask/shared/RefKind";
import type CommitShaPolicy from "./CommitShaPolicy";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";
import type RefNamePolicy from "./RefNamePolicy";
import type TargetReaderInterface from "./TargetReaderInterface";

/** Reads `target` of a file-view question: `{ kind: "file", refKind, ref, sha, text? }`. */
export default class FileTargetReader implements TargetReaderInterface {
  public constructor(
    private readonly _fields: JsonFields,
    private readonly _shas: CommitShaPolicy,
    private readonly _refs: RefNamePolicy,
    private readonly _refKinds: RefKindGuard,
  ) {}

  public read(value: object): FileTargetDto {
    const refKind = this.refKind(value);
    const ref = this._fields.string(value, "ref", "target.ref");
    if (!this._refs.isValid(ref)) {
      throw new InvalidFieldError("target.ref must be a valid branch or tag name");
    }

    const sha = this._fields.string(value, "sha", "target.sha");
    if (!this._shas.isValid(sha)) {
      throw new InvalidFieldError("target.sha must be a full commit sha (40 or 64 lowercase hex digits)");
    }

    const target: FileTargetDto = { kind: "file", refKind, ref, sha };
    const text = this.text(value);
    if (text !== undefined) {
      target.text = text;
    }

    return target;
  }

  private refKind(value: object): RefKind {
    const raw: unknown = Reflect.get(value, "refKind");
    const refKind = this._refKinds.check(raw);
    if (refKind === undefined) {
      throw new InvalidFieldError(`target.refKind must be one of ${RefKindGuard.KINDS.join(", ")}`);
    }

    return refKind;
  }

  /** Missing (or `null`) when the file isn't sent, as for a file too large for the `diff` mode. */
  private text(value: object): FileTextDto | undefined {
    if (this._fields.isMissing(value, "text")) {
      return undefined;
    }

    const text: unknown = Reflect.get(value, "text");
    if (typeof text !== "object" || text === null) {
      throw new InvalidFieldError("target.text must be an object with text, firstLine and trimmed");
    }

    return {
      text: this._fields.string(text, "text", "target.text.text"),
      firstLine: this._fields.positiveInteger(text, "firstLine", "target.text.firstLine"),
      trimmed: this._fields.boolean(text, "trimmed", "target.text.trimmed"),
    };
  }
}
