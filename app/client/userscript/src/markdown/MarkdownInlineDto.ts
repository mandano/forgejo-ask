/** A piece of a line of Markdown text: plain text, a code span, emphasis or a link. */
type MarkdownInlineDto =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; children: MarkdownInlineDto[] }
  | { kind: "emphasis"; children: MarkdownInlineDto[] }
  | { kind: "link"; href: string; children: MarkdownInlineDto[] };

export default MarkdownInlineDto;
