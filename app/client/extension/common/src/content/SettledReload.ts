import type ExtensionValueStore from "../storage/ExtensionValueStore";

/** Reloads the page once every write has reached the storage: a reload right after a change could lose it. */
export default class SettledReload {
  public constructor(
    private readonly _values: Pick<ExtensionValueStore, "settled">,
    private readonly _reload: () => void,
  ) {}

  public async run(): Promise<void> {
    await this._values.settled();
    this._reload();
  }
}
