import type TargetDto from "@forgejo-ask/shared/TargetDto";
import type TargetKind from "@forgejo-ask/shared/TargetKind";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";
import type TargetReaderInterface from "./TargetReaderInterface";

/**
 * Reads a question's `target` with the reader of its kind. A body without `target` (or with JSON
 * `null`) comes from a client before commit and file questions and is read as a PR question by the legacy reader.
 */
export default class TargetReader {
  public constructor(
    private readonly _fields: JsonFields,
    private readonly _kinds: TargetKindGuard,
    private readonly _readers: ReadonlyMap<TargetKind, TargetReaderInterface>,
    private readonly _legacy: TargetReaderInterface,
  ) {}

  public read(body: object): TargetDto {
    if (this._fields.isMissing(body, "target")) {
      return this._legacy.read(body);
    }

    const value: unknown = Reflect.get(body, "target");
    if (typeof value !== "object" || value === null) {
      throw new InvalidFieldError("target must be an object with a kind");
    }

    const rawKind: unknown = Reflect.get(value, "kind");
    const kind = this._kinds.check(rawKind);
    const reader = kind === undefined ? undefined : this._readers.get(kind);
    if (reader === undefined) {
      throw new InvalidFieldError(`target.kind must be one of ${TargetKindGuard.KINDS.join(", ")}`);
    }

    return reader.read(value);
  }
}
