import type MarkdownInlineDto from "./MarkdownInlineDto";

export default interface InlineParserInterface {
  parse(text: string): MarkdownInlineDto[];
}
