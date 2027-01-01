/**
 * Reads a variable that may hold one value per Forgejo origin: `origin=value` pairs, separated by
 * commas. With a single allowed origin the value may stand alone, as before several could be
 * listed. With more it may not: guessing could send one instance's token to another. The errors
 * never quote a value, since it may be a token.
 */
export default class PerOriginSetting {
  private static readonly PAIR = /^(https?:\/\/[^=,\s]+)=(.*)$/i;

  public constructor(private readonly _name: string) {}

  /** The values by origin; an origin without one is missing. `origins` are the allowed ones. */
  public read(raw: string | undefined, origins: readonly string[]): Map<string, string> {
    const text = (raw ?? "").trim();
    if (text === "") {
      return new Map();
    }

    const [only] = origins;
    if (origins.length === 1 && only !== undefined && !PerOriginSetting.PAIR.test(text)) {
      return new Map([[only, text]]);
    }

    return this.pairs(text, origins);
  }

  private pairs(text: string, origins: readonly string[]): Map<string, string> {
    const values = new Map<string, string>();
    for (const entry of text.split(",")) {
      const pair = entry.trim();
      if (pair === "") {
        continue;
      }

      const [origin, value] = this.pair(pair);
      if (!origins.includes(origin)) {
        throw new Error(`${this._name} names ${origin}, which FORGEJO_ASK_ALLOWED_ORIGIN doesn't list`);
      }

      if (values.has(origin)) {
        throw new Error(`${this._name} names ${origin} twice`);
      }
      values.set(origin, value);
    }

    return values;
  }

  private pair(text: string): [string, string] {
    const match = PerOriginSetting.PAIR.exec(text);
    const [, left = "", right = ""] = match ?? [];
    const value = right.trim();
    if (value === "" || !URL.canParse(left)) {
      throw new Error(`${this._name} must list origin=value pairs separated by commas, for example https://codeberg.org=…, when it is set for several origins`);
    }

    const url = new URL(left);
    return [url.origin, value];
  }
}
