/**
 * Quotes values for a systemd unit. systemd replaces `%` in both places, but `$` in a command only:
 * a `$$` in `Environment=` would stay two characters.
 */
export default class UnitQuoting {
  /** One argument of an `Exec…=` line. */
  public argument(value: string): string {
    const quoted = this.quoted(value);
    return quoted.replaceAll("$", "$$$$");
  }

  /** The value of an `Environment=` line. */
  public assignment(name: string, value: string): string {
    return this.quoted(`${name}=${value}`);
  }

  /** A line break would end the line and let the rest of the value pass as a directive. */
  private quoted(value: string): string {
    if (/\p{Cc}/u.test(value)) {
      throw new Error("a setting holds a line break or another control character, which a systemd unit can't");
    }

    const escaped = value.replaceAll("\\", "\\\\").replaceAll('"', '\\"').replaceAll("%", "%%");
    return `"${escaped}"`;
  }
}
