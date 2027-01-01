/**
 * Finds the major version of every Node image reference in a text: `node:26-slim`,
 * `docker.io/library/node:26.15.1-bookworm`, and also runner images named after Node,
 * such as `runner-node-tools:24.11.0`.
 */
export default class FindNodeImageMajors {
  private static readonly _pattern = /(?:^|[\s/"])[\w.-]*node[\w.-]*:(\d+)/gm;

  public run(text: string): number[] {
    const majors: number[] = [];
    for (const match of text.matchAll(FindNodeImageMajors._pattern)) {
      const major = Number(match[1]);
      majors.push(major);
    }

    return majors;
  }
}
