import type InlineMatchDto from "./InlineMatchDto";
import type InlineParserInterface from "./InlineParserInterface";

/** Recognises one kind of inline Markdown at a position, or returns `undefined`. */
export default interface InlineMatcherInterface {
  /** The parser reads nested text, such as the content of emphasis or a link label. */
  match(text: string, index: number, parser: InlineParserInterface): InlineMatchDto | undefined;
}
