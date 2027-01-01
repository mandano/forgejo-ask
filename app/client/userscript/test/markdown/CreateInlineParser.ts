import CodeSpanMatcher from "../../src/markdown/CodeSpanMatcher";
import DelimiterMatcher from "../../src/markdown/DelimiterMatcher";
import EscapeMatcher from "../../src/markdown/EscapeMatcher";
import InlineParser from "../../src/markdown/InlineParser";
import LinkMatcher from "../../src/markdown/LinkMatcher";
import LinkUrlGuard from "../../src/markdown/LinkUrlGuard";

/** An inline parser wired like the one in `main.ts`. */
export default class CreateInlineParser {
  public run(): InlineParser {
    return new InlineParser([
      new EscapeMatcher(),
      new CodeSpanMatcher(),
      new LinkMatcher(new LinkUrlGuard()),
      new DelimiterMatcher("**", "strong", false),
      new DelimiterMatcher("__", "strong", true),
      new DelimiterMatcher("*", "emphasis", false),
      new DelimiterMatcher("_", "emphasis", true),
    ]);
  }
}
