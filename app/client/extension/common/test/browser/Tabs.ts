import type TabsApi from "../../src/browser/TabsApi";
import type Messages from "./Messages";

/** `chrome.tabs` with one active tab. Without `page` the extension doesn't run in it. */
export default class Tabs implements TabsApi {
  public active: { id?: number }[] = [{ id: 7 }];

  public constructor(private readonly _page?: Messages) {}

  public async query(): Promise<{ id?: number }[]> {
    return this.active;
  }

  public async sendMessage(_tabId: number, message: unknown): Promise<unknown> {
    if (this._page === undefined) {
      throw new Error("Could not establish connection. Receiving end does not exist.");
    }

    return this._page.deliver(message);
  }
}
