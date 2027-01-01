import type MarkdownBlockDto from "./MarkdownBlockDto";

export default interface MarkdownParserInterface {
  parse(lines: string[]): MarkdownBlockDto[];
}
