import type MatchPattern from "./MatchPattern";
import type UserscriptHeader from "./UserscriptHeader";

/**
 * The init script that stands in for the userscript manager: it runs the userscript at
 * `DOMContentLoaded` (close to `@run-at document-idle`), and only on pages its own `@match` lines
 * match. So a wrong match pattern in the build fails a spec instead of being worked around.
 */
export default class UserscriptInitScript {
  public constructor(
    private readonly _header: UserscriptHeader,
    private readonly _pattern: MatchPattern,
  ) {}

  public source(userscript: string): string {
    const patterns = this._header.matches(userscript);
    const sources = patterns.map((pattern) => this._pattern.toRegExpSource(pattern));
    const list = JSON.stringify(sources);
    return [
      `if (${list}.some(function (source) { return new RegExp(source).test(location.href); })) {`,
      "  document.addEventListener(\"DOMContentLoaded\", function () {",
      userscript,
      "  });",
      "}",
      "",
    ].join("\n");
  }
}
