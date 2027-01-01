/** The text of a built userscript: its header block with the given `@match` lines, then a body. */
export default class CreateUserscript {
  public run(matches: string[], body: string): string {
    const matchLines = matches.map((match) => `// @match        ${match}`);
    return [
      "// ==UserScript==",
      "// @name         Forgejo Ask",
      ...matchLines,
      "// @grant        GM_getValue",
      "// ==/UserScript==",
      "// @match        http://after.invalid/*",
      body,
      "",
    ].join("\n");
  }
}
