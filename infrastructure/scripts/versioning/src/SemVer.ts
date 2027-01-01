/** A release version `major.minor.patch`: plain numbers, no leading zeros, no pre-release part. */
export default class SemVer {
  private static readonly PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

  public constructor(
    public readonly major: number,
    public readonly minor: number,
    public readonly patch: number,
  ) {}

  /** The version in `text`, or `undefined` when it has any other shape. */
  public static parse(text: string): SemVer | undefined {
    const match = SemVer.PATTERN.exec(text);
    if (match === null) {
      return undefined;
    }

    const [, major, minor, patch] = match;
    return new SemVer(Number(major), Number(minor), Number(patch));
  }

  public toString(): string {
    return `${this.major}.${this.minor}.${this.patch}`;
  }
}
