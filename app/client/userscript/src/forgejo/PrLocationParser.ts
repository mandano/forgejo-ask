import type PrLocationDto from "./PrLocationDto";

/** Reads owner, repo and PR number from a "Files changed" path such as `/spike/demo/pulls/1/files`. */
export default class PrLocationParser {
  private static readonly PATTERN = /^\/([^/]+)\/([^/]+)\/pulls\/(\d+)\/files(?:\/|$)/;

  public parse(pathname: string): PrLocationDto | undefined {
    const match = PrLocationParser.PATTERN.exec(pathname);
    if (match === null) {
      return undefined;
    }

    const [, owner, repo, number] = match;
    if (owner === undefined || repo === undefined || number === undefined) {
      return undefined;
    }

    return {
      kind: "pr",
      owner: decodeURIComponent(owner),
      repo: decodeURIComponent(repo),
      number: Number(number),
    };
  }
}
