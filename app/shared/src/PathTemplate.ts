/**
 * A route path such as `/v1/sessions/:sessionId`. A segment starting with `:` is a parameter.
 * The userscript fills it, and the backend matches request paths against it.
 */
export default class PathTemplate {
  private readonly _segments: readonly string[];

  public constructor(public readonly template: string) {
    this._segments = template.split("/");
  }

  /** The path with every parameter URI-encoded. Throws when a parameter has no value. */
  public fill(values: Readonly<Record<string, string>> = {}): string {
    const segments = this._segments.map((segment) => this.fillSegment(segment, values));
    return segments.join("/");
  }

  /** The decoded parameters, or `undefined` when the path doesn't match (or isn't valid URI encoding). */
  public match(path: string): Map<string, string> | undefined {
    const segments = path.split("/");
    if (segments.length !== this._segments.length) {
      return undefined;
    }

    const params = new Map<string, string>();
    for (const [index, expected] of this._segments.entries()) {
      const actual = segments[index] ?? "";
      if (!this.matchSegment(expected, actual, params)) {
        return undefined;
      }
    }

    return params;
  }

  private fillSegment(segment: string, values: Readonly<Record<string, string>>): string {
    if (!segment.startsWith(":")) {
      return segment;
    }

    const name = segment.slice(1);
    const value = values[name];
    if (value === undefined) {
      throw new Error(`no value for :${name} in ${this.template}`);
    }

    return encodeURIComponent(value);
  }

  private matchSegment(expected: string, actual: string, params: Map<string, string>): boolean {
    if (!expected.startsWith(":")) {
      return expected === actual;
    }

    const value = this.tryDecode(actual);
    if (value === undefined || value === "") {
      return false;
    }

    params.set(expected.slice(1), value);
    return true;
  }

  private tryDecode(segment: string): string | undefined {
    try {
      return decodeURIComponent(segment);
    } catch {
      return undefined;
    }
  }
}
