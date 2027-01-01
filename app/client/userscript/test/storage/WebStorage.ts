/** An in-memory implementation of the Web Storage API, like `localStorage`. */
export default class WebStorage implements Storage {
  [name: string]: unknown;
  private readonly _items = new Map<string, string>();

  public get length(): number {
    return this._items.size;
  }

  public clear(): void {
    this._items.clear();
  }

  public getItem(key: string): string | null {
    return this._items.get(key) ?? null;
  }

  public key(index: number): string | null {
    const keys = [...this._items.keys()];
    return keys[index] ?? null;
  }

  public removeItem(key: string): void {
    this._items.delete(key);
  }

  public setItem(key: string, value: string): void {
    this._items.set(key, value);
  }
}
