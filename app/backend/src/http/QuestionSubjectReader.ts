import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type TargetDto from "@forgejo-ask/shared/TargetDto";
import type FileQuestionRules from "./FileQuestionRules";
import InvalidFieldError from "./InvalidFieldError";
import type JsonFields from "./JsonFields";
import type QuestionSubjectDto from "./QuestionSubjectDto";
import type TargetReader from "./TargetReader";

/**
 * Reads what a question is about from an untrusted body: its target, file and line, and the diff
 * and hunk that come with it. A file target sends the file in the target, so its question has no
 * diff; any other target must send one.
 */
export default class QuestionSubjectReader {
  public constructor(
    private readonly _targets: TargetReader,
    private readonly _fileRules: FileQuestionRules,
    private readonly _fields: JsonFields,
  ) {}

  public read(body: object): QuestionSubjectDto {
    const filePath = this.filePath(body);
    const line = this.line(body);
    if (filePath === undefined && line !== undefined) {
      throw new InvalidFieldError("line needs a filePath");
    }

    const target = this._targets.read(body);
    if (target.kind === "file") {
      this._fileRules.check(body, filePath, line);
      return { target, filePath, line, hunk: "", diff: "", diffTrimmed: false };
    }

    return this.withDiff(body, target, filePath, line);
  }

  private withDiff(body: object, target: TargetDto, filePath: string | undefined, line: LineAnchorDto | undefined): QuestionSubjectDto {
    return {
      target,
      filePath,
      line,
      hunk: this._fields.string(body, "hunk"),
      diff: this._fields.string(body, "diff"),
      diffTrimmed: this._fields.boolean(body, "diffTrimmed"),
    };
  }

  private filePath(body: object): string | undefined {
    if (this._fields.isMissing(body, "filePath")) {
      return undefined;
    }

    const value: unknown = Reflect.get(body, "filePath");
    if (typeof value !== "string" || value === "") {
      throw new InvalidFieldError("filePath must be a non-empty string");
    }

    return value;
  }

  private line(body: object): LineAnchorDto | undefined {
    const value: unknown = Reflect.get(body, "line");
    if (value === undefined || value === null) {
      return undefined;
    }

    if (typeof value !== "object" || !("side" in value) || !("number" in value)) {
      throw new InvalidFieldError("line must be an object with side and number");
    }

    const side = value.side;
    if (side !== "left" && side !== "right") {
      throw new InvalidFieldError("line.side must be left or right");
    }

    const number = value.number;
    if (typeof number !== "number" || !Number.isInteger(number) || number < 1) {
      throw new InvalidFieldError("line.number must be a positive integer");
    }

    return { side, number };
  }
}
