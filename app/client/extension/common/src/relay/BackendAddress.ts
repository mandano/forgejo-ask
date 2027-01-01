import type SettingsStoreInterface from "userscript/settings/SettingsStoreInterface";
import type ExtensionValueStore from "../storage/ExtensionValueStore";
import type BackendAddressInterface from "./BackendAddressInterface";

/**
 * The backend's address from the extension's storage, read anew for every request: the background
 * may have been stopped since the last one, and the user may have changed the address.
 */
export default class BackendAddress implements BackendAddressInterface {
  public constructor(
    private readonly _values: ExtensionValueStore,
    private readonly _settings: SettingsStoreInterface,
  ) {}

  public async load(): Promise<string | undefined> {
    const isRead = await this.tryRead();
    return isRead ? this._settings.load().backendUrl : undefined;
  }

  private async tryRead(): Promise<boolean> {
    try {
      await this._values.read();
      return true;
    } catch {
      return false;
    }
  }
}
