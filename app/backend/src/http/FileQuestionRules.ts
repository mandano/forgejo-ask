import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";

/**
 * What a question about a file view must look like: it names its file, a line is on the `right`
 * side (a file view has only one), and it sends no diff or hunk, since the file's text comes in the
 * target. An empty `diff` or `hunk` and a `false` `diffTrimmed` count as none.
 */
export default class FileQuestionRules {
  public constructor(private readonly _fields: JsonFields) {}

  public check(body: object, filePath: string | undefined, line: LineAnchorDto | undefined): void {
    if (filePath === undefined) {
      throw new InvalidFieldError("filePath is required for a file target");
    }

    if (line !== undefined && line.side !== "right") {
      throw new InvalidFieldError("line.side must be right for a file target");
    }

    this.rejectText(body, "diff");
    this.rejectText(body, "hunk");
    if (!this._fields.isMissing(body, "diffTrimmed") && this._fields.boolean(body, "diffTrimmed") !== false) {
      throw new InvalidFieldError("diffTrimmed must be false for a file target");
    }
  }

  private rejectText(body: object, name: string): void {
    if (!this._fields.isMissing(body, name) && this._fields.string(body, name) !== "") {
      throw new InvalidFieldError(`a file target sends no ${name}; its text goes into target.text`);
    }
  }
}
