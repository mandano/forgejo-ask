/** A block of Markdown. Text fields hold the raw inline Markdown; `InlineParser` reads it. */
type MarkdownBlockDto =
  | { kind: "heading"; level: number; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "code"; text: string }
  | { kind: "list"; ordered: boolean; start: number; items: MarkdownBlockDto[][] }
  | { kind: "quote"; blocks: MarkdownBlockDto[] }
  | { kind: "rule" }
  | { kind: "table"; header: string[]; rows: string[][] };

export default MarkdownBlockDto;
