import type PortApi from "../../src/browser/PortApi";

/**
 * One end of a port. As in the browser, messages are copied, closing it calls only the other end's
 * `onDisconnect`, and `postMessage` throws on a closed port. Messages arrive at once.
 */
export default class Port implements PortApi {
  /** What the other end posted. */
  public readonly received: unknown[] = [];
  public sender?: { id?: string };
  public closed = false;
  private _peer: Port | undefined;
  private readonly _messageListeners: ((message: unknown) => void)[] = [];
  private readonly _disconnectListeners: (() => void)[] = [];

  public readonly onMessage = {
    addListener: (listener: (message: unknown) => void): void => void this._messageListeners.push(listener),
  };

  public readonly onDisconnect = {
    addListener: (listener: () => void): void => void this._disconnectListeners.push(listener),
  };

  public constructor(public readonly name: string) {}

  /** Connects the two ends. */
  public join(peer: Port): void {
    this._peer = peer;
    peer._peer = this;
  }

  public postMessage(message: unknown): void {
    if (this.closed) {
      throw new Error("Attempting to use a disconnected port object");
    }

    const copy = structuredClone(message);
    this._peer?.receive(copy);
  }

  public disconnect(): void {
    if (this.closed) {
      return;
    }

    this.closed = true;
    this._peer?.closeFromPeer();
  }

  private receive(message: unknown): void {
    this.received.push(message);
    for (const listener of this._messageListeners) {
      listener(message);
    }
  }

  private closeFromPeer(): void {
    this.closed = true;
    for (const listener of this._disconnectListeners) {
      listener();
    }
  }
}
