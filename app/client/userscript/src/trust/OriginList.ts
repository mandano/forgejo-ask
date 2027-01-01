import type ValueStoreInterface from "../settings/ValueStoreInterface";
import type OriginListGuard from "./OriginListGuard";

/**
 * A list of origins kept as JSON in the userscript manager's storage, which a page can't read or
 * change. It is read at each call, so a change made in another tab counts at once.
 */
export default class OriginList {
  public constructor(
    private readonly _values: ValueStoreInterface,
    private readonly _key: string,
    private readonly _guard: OriginListGuard,
  ) {}

  public all(): string[] {
    const stored = this._values.get(this._key);
    if (typeof stored !== "string") {
      return [];
    }

    const json = this.tryParse(stored);
    return this._guard.check(json);
  }

  public has(origin: string): boolean {
    const origins = this.all();
    return origins.includes(origin);
  }

  public add(origin: string): void {
    const origins = this.all();
    if (!origins.includes(origin)) {
      this.save([...origins, origin]);
    }
  }

  public remove(origin: string): void {
    const origins = this.all();
    const kept = origins.filter((known) => known !== origin);
    this.save(kept);
  }

  /** An empty list leaves no value behind. */
  private save(origins: string[]): void {
    if (origins.length === 0) {
      this._values.remove(this._key);
      return;
    }

    const json = JSON.stringify(origins);
    this._values.set(this._key, json);
  }

  private tryParse(stored: string): unknown {
    try {
      return JSON.parse(stored);
    } catch {
      return undefined;
    }
  }
}
