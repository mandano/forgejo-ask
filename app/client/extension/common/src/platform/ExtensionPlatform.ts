import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type MenuInterface from "userscript/platform/MenuInterface";
import type PlatformInterface from "userscript/platform/PlatformInterface";
import type ValueStoreInterface from "userscript/settings/ValueStoreInterface";

/** The extension's storage, its way to the backend through the background, and its toolbar menu. */
export default class ExtensionPlatform implements PlatformInterface {
  public readonly product = "extension";

  public constructor(
    public readonly values: ValueStoreInterface,
    public readonly backendTransport: StreamingTransportInterface,
    public readonly menu: MenuInterface,
  ) {}
}
