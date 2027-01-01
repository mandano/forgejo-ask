import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type JsonFields from "./JsonFields";
import type TargetReaderInterface from "./TargetReaderInterface";

/** Reads `target` of a PR question: `{ kind: "pr", pr, title, description }`. */
export default class PrTargetReader implements TargetReaderInterface {
  public constructor(private readonly _fields: JsonFields) {}

  public read(value: object): PrTargetDto {
    return {
      kind: "pr",
      pr: this._fields.positiveInteger(value, "pr", "target.pr"),
      title: this._fields.string(value, "title", "target.title"),
      description: this._fields.string(value, "description", "target.description"),
    };
  }
}
