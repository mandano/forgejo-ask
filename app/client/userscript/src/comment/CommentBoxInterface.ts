import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type CommentFillResult from "./CommentFillResult";

export default interface CommentBoxInterface {
  /** Opens Forgejo's comment box on a line and adds the text to it. Never submits it. */
  fill(filePath: string, line: LineAnchorDto, text: string): Promise<CommentFillResult>;
}
