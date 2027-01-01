import type PortApi from "./PortApi";

/** The part of `chrome.runtime` the extension uses. Firefox and Chrome share it. */
type RuntimeApi = {
  /** The extension's own id. */
  id: string;
  /** Opens a port to the extension's background. Throws in a page that outlived its extension, after an update. */
  connect: (info: { name: string }) => PortApi;
  onConnect: {
    addListener: (listener: (port: PortApi) => void) => void;
  };
};

export default RuntimeApi;
