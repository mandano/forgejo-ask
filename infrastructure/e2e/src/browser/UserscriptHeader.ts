/** Reads the `@match` lines from the `==UserScript==` block of a built userscript. */
export default class UserscriptHeader {
  private static readonly _block = /^\/\/ ==UserScript==\n([\s\S]*?)^\/\/ ==\/UserScript==/m;
  private static readonly _match = /^\/\/ @match\s+(\S+)\s*$/gm;

  public matches(userscript: string): string[] {
    const block = UserscriptHeader._block.exec(userscript);
    if (block === null || block[1] === undefined) {
      throw new Error("The userscript has no ==UserScript== block");
    }

    const patterns: string[] = [];
    for (const line of block[1].matchAll(UserscriptHeader._match)) {
      if (line[1] !== undefined) {
        patterns.push(line[1]);
      }
    }

    return patterns;
  }
}
