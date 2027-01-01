/** Splits the output of a git command run with `-z` into its non-empty entries. */
export default class NulSeparatedList {
  public parse(output: string): string[] {
    const entries = output.split("\0");
    return entries.filter(NulSeparatedList.isNotEmpty);
  }

  private static isNotEmpty(entry: string): boolean {
    return entry !== "";
  }
}
