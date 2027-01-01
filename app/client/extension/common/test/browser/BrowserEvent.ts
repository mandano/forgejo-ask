/** An event of the browser without arguments, such as `chrome.runtime.onStartup`. */
export default class BrowserEvent {
  private readonly _listeners: (() => void)[] = [];

  public addListener(listener: () => void): void {
    this._listeners.push(listener);
  }

  public fire(): void {
    for (const listener of this._listeners) {
      listener();
    }
  }
}
