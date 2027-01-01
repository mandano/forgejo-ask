import type InlineMatchDto from "./InlineMatchDto";
import type InlineMatcherInterface from "./InlineMatcherInterface";

/** A backslash before ASCII punctuation (`\*`) shows the character itself. */
export default class EscapeMatcher implements InlineMatcherInterface {
  private static readonly ESCAPABLE = /^[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]$/;

  public match(text: string, index: number): InlineMatchDto | undefined {
    const next = text.charAt(index + 1);
    if (text.charAt(index) !== "\\" || !EscapeMatcher.ESCAPABLE.test(next)) {
      return undefined;
    }

    return { node: { kind: "text", text: next }, next: index + 2 };
  }
}
