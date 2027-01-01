import type MarkdownBlockDto from "./MarkdownBlockDto";

/** A block a reader found, and the index of the first line after it. */
type BlockReadDto = {
  block: MarkdownBlockDto;
  next: number;
};

export default BlockReadDto;
