import type AskRequestSourceInterface from "../app/AskRequestSourceInterface";
import type RowReaderInterface from "../forgejo/RowReaderInterface";
import type LineSourceInterface from "../threads/LineSourceInterface";
import type ButtonLayoutDto from "../ui/ButtonLayoutDto";

/** What a question sends along, where its line threads read their lines, and how the page's rows are read: the diff, or the viewed file. */
export default interface SourceContextInterface {
  readonly lineSource: LineSourceInterface;
  readonly requests: AskRequestSourceInterface;
  readonly reader: RowReaderInterface;
  readonly layout: ButtonLayoutDto;
}
