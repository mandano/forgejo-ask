/** Which of the given workspace packages a source text imports, re-exports or loads dynamically. */
export default class FindWorkspaceImports {
  private static readonly PATTERN = /\b(?:from|import)\s*\(?\s*["']([^"']+)["']/g;

  public constructor(private readonly _packageNames: string[]) {}

  public run(text: string): Set<string> {
    const names = new Set<string>();
    for (const match of text.matchAll(FindWorkspaceImports.PATTERN)) {
      const specifier = match[1];
      const name = specifier === undefined ? undefined : this.packageOf(specifier);
      if (name !== undefined) {
        names.add(name);
      }
    }

    return names;
  }

  private packageOf(specifier: string): string | undefined {
    return this._packageNames.find((name) => specifier === name || specifier.startsWith(`${name}/`));
  }
}
