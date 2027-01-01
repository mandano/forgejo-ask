import type MarkdownInlineDto from "./MarkdownInlineDto";

/** An inline node a matcher found, and the index of the first character after it. */
type InlineMatchDto = {
  node: MarkdownInlineDto;
  next: number;
};

export default InlineMatchDto;
