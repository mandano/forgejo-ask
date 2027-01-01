/** Checks a stored list of origins: whatever isn't an origin (`https://codeberg.org`) is dropped. */
export default class OriginListGuard {
  public check(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }

    const origins: string[] = [];
    for (const item of value) {
      if (typeof item === "string" && this.tryOrigin(item) === item && !origins.includes(item)) {
        origins.push(item);
      }
    }

    return origins;
  }

  private tryOrigin(text: string): string | undefined {
    try {
      return new URL(text).origin;
    } catch {
      return undefined;
    }
  }
}
