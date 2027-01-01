import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type JsonFields from "./JsonFields";
import type TargetReaderInterface from "./TargetReaderInterface";

/**
 * Reads the PR target of a body without `target`, as clients before commit and file questions send it: `pr`,
 * `prTitle` and `prDescription` at the top level.
 */
export default class LegacyPrTargetReader implements TargetReaderInterface {
  public constructor(private readonly _fields: JsonFields) {}

  public read(body: object): PrTargetDto {
    return {
      kind: "pr",
      pr: this._fields.positiveInteger(body, "pr"),
      title: this._fields.string(body, "prTitle"),
      description: this._fields.string(body, "prDescription"),
    };
  }
}
