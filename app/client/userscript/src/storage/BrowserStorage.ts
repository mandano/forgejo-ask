import type StorageInterface from "./StorageInterface";

/** Adapter over the Web Storage API (`localStorage`). */
export default class BrowserStorage implements StorageInterface {
  public constructor(private readonly _storage: Storage) {}

  public get(key: string): string | undefined {
    return this._storage.getItem(key) ?? undefined;
  }

  public set(key: string, value: string): void {
    this._storage.setItem(key, value);
  }

  public remove(key: string): void {
    this._storage.removeItem(key);
  }

  public keys(): string[] {
    const keys: string[] = [];
    for (let index = 0; index < this._storage.length; index++) {
      const key = this._storage.key(index);
      if (key !== null) {
        keys.push(key);
      }
    }

    return keys;
  }
}
