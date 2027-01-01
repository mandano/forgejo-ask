import type TabsApi from "../browser/TabsApi";
import type MenuCommand from "../platform/MenuCommand";

/** The page the user is looking at when they open the toolbar menu. */
export default class ActiveTab {
  public constructor(private readonly _tabs: TabsApi) {}

  /** Whether the page took the command. It doesn't when the extension isn't running there. */
  public async send(command: MenuCommand): Promise<boolean> {
    const [tab] = await this._tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined) {
      return false;
    }

    const answer = await this.trySend(tab.id, command);
    return answer === true;
  }

  private async trySend(tabId: number, command: MenuCommand): Promise<unknown> {
    try {
      return await this._tabs.sendMessage(tabId, command);
    } catch {
      return undefined;
    }
  }
}
