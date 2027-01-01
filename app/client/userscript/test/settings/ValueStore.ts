import type ValueStoreInterface from "../../src/settings/ValueStoreInterface";

export default class ValueStore implements ValueStoreInterface {
  public readonly values = new Map<string, unknown>();

  public get(key: string): unknown {
    return this.values.get(key);
  }

  public set(key: string, value: string): void {
    this.values.set(key, value);
  }

  public remove(key: string): void {
    this.values.delete(key);
  }
}
