import type PortApi from "../../src/browser/PortApi";
import type RuntimeApi from "../../src/browser/RuntimeApi";
import Port from "./Port";

/** `chrome.runtime` with the page and the background in one process. */
export default class Runtime implements RuntimeApi {
  public readonly id = "forgejo-ask-extension";
  /** The background's end of every port opened so far. */
  public readonly accepted: Port[] = [];
  private readonly _listeners: ((port: PortApi) => void)[] = [];

  public readonly onConnect = {
    addListener: (listener: (port: PortApi) => void): void => void this._listeners.push(listener),
  };

  public connect(info: { name: string }): Port {
    return this.connectAs(info.name, this.id);
  }

  /** Opens a port as another extension would, or a page without an id. */
  public connectAs(name: string, senderId: string | undefined): Port {
    const page = new Port(name);
    const background = new Port(name);
    page.join(background);
    background.sender = { id: senderId };
    this.accepted.push(background);
    for (const listener of this._listeners) {
      listener(background);
    }

    return page;
  }
}
