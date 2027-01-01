/**
 * The part of a `chrome.runtime` port the extension uses. Firefox and Chrome share it. `postMessage`
 * throws once the port is closed, and `onDisconnect` is only called when the other side closes it.
 */
type PortApi = {
  name: string;
  /** Who opened the port. Set only on the receiving side. */
  sender?: { id?: string };
  postMessage: (message: unknown) => void;
  disconnect: () => void;
  onMessage: {
    addListener: (listener: (message: unknown) => void) => void;
  };
  onDisconnect: {
    addListener: (listener: () => void) => void;
  };
};

export default PortApi;
