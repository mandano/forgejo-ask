import type ValueStoreInterface from "./ValueStoreInterface";

type GetValue = (key: string, defaultValue?: unknown) => unknown;
type SetValue = (key: string, value: unknown) => void;
type DeleteValue = (key: string) => void;

/** Adapter over `GM_getValue` / `GM_setValue` / `GM_deleteValue`, which keep values out of the page's reach. */
export default class GmValueStore implements ValueStoreInterface {
  public constructor(
    private readonly _getValue: GetValue,
    private readonly _setValue: SetValue,
    private readonly _deleteValue: DeleteValue,
  ) {}

  public get(key: string): unknown {
    return this._getValue(key, undefined);
  }

  public set(key: string, value: string): void {
    this._setValue(key, value);
  }

  public remove(key: string): void {
    this._deleteValue(key);
  }
}
