/** The values that follow each occurrence of a flag in a command line, such as every `--volume`. */
export default class FlagValues {
  public run(args: string[], flag: string): string[] {
    const values: string[] = [];
    let previous: string | undefined;
    for (const arg of args) {
      if (previous === flag) {
        values.push(arg);
      }
      previous = arg;
    }

    return values;
  }
}
