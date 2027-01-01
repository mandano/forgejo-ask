import type StreamingTransportInterface from "../backend/StreamingTransportInterface";
import type ValueStoreInterface from "../settings/ValueStoreInterface";
import type MenuInterface from "./MenuInterface";

/**
 * What differs between the ways the script can be installed. The contexts wire everything else and
 * know only this contract, so no other code depends on a userscript manager or an extension API.
 */
export default interface PlatformInterface {
  /** What the user has to update when the backend is newer. */
  readonly product: "userscript" | "extension";
  /** Private storage for the settings, out of the page's reach. */
  readonly values: ValueStoreInterface;
  /** The way to the local backend, on http and https pages. */
  readonly backendTransport: StreamingTransportInterface;
  readonly menu: MenuInterface;
}
