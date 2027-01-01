import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";

/** A thematic break: three or more `-`, `*` or `_` on a line of their own. */
export default class RuleReader implements BlockReaderInterface {
  private static readonly RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

  public starts(lines: string[], index: number): boolean {
    const line = lines[index] ?? "";
    return RuleReader.RULE.test(line);
  }

  public read(_lines: string[], start: number): BlockReadDto {
    return { block: { kind: "rule" }, next: start + 1 };
  }
}
