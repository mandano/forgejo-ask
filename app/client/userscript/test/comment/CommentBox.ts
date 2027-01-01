import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type CommentBoxInterface from "../../src/comment/CommentBoxInterface";
import type CommentFillResult from "../../src/comment/CommentFillResult";

type FillDto = { filePath: string; line: LineAnchorDto; text: string };

/** Records what would be typed into Forgejo's comment box and answers with a fixed result. */
export default class CommentBox implements CommentBoxInterface {
  public readonly fills: FillDto[] = [];

  public constructor(private readonly _result: CommentFillResult = "filled") {}

  public async fill(filePath: string, line: LineAnchorDto, text: string): Promise<CommentFillResult> {
    this.fills.push({ filePath, line, text });
    return this._result;
  }
}
