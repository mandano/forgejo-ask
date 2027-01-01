import type { CDPSession, Locator, Page } from "@playwright/test";
import FindDomNode from "../../src/browser/FindDomNode";
import type ExtensionToolbarMenuPage from "./ExtensionToolbarMenuPage";

/**
 * The settings popup as the extension opens it. Its shadow root is closed and, unlike the userscript's in
 * these tests, can't be forced open. The debugger still finds the fields; they are filled by keyboard.
 */
export default class ExtensionSettingsPopupPage {
  private static readonly HOST_CLASS = "forgejo-ask-settings-host";

  public constructor(
    private readonly _page: Page,
    private readonly _menu: ExtensionToolbarMenuPage,
  ) {}

  public get host(): Locator {
    return this._page.locator(`.${ExtensionSettingsPopupPage.HOST_CLASS}`);
  }

  public async open(): Promise<void> {
    await this._menu.choose("Settings");
    await this.host.waitFor({ state: "attached" });
  }

  public async save(backendUrl: string, secret: string): Promise<void> {
    const session = await this._page.context().newCDPSession(this._page);
    await this.fill(session, "url", backendUrl);
    await this.fill(session, "password", secret);
    await this._page.keyboard.press("Enter");
    await this.host.waitFor({ state: "detached" });
    await session.detach();
  }

  /** Where the dialog is in the window, without the dimmed page around it. */
  public async dialogBox(): Promise<{ x: number; y: number; width: number; height: number }> {
    const session = await this._page.context().newCDPSession(this._page);
    const { root } = await session.send("DOM.getDocument", { depth: -1, pierce: true });
    const find = new FindDomNode(ExtensionSettingsPopupPage.HOST_CLASS);
    const nodeId = find.dialog(root);
    if (nodeId === undefined) {
      throw new Error("The settings popup has no dialog");
    }

    const { model } = await session.send("DOM.getBoxModel", { nodeId });
    await session.detach();
    const [x, y] = model.border;
    if (x === undefined || y === undefined) {
      throw new Error("The settings popup's dialog has no box");
    }

    return { x, y, width: model.width, height: model.height };
  }

  private async fill(session: CDPSession, type: string, value: string): Promise<void> {
    const { root } = await session.send("DOM.getDocument", { depth: -1, pierce: true });
    const find = new FindDomNode(ExtensionSettingsPopupPage.HOST_CLASS);
    const nodeId = find.input(root, type);
    if (nodeId === undefined) {
      throw new Error(`The settings popup has no field of the type ${type}`);
    }

    await session.send("DOM.focus", { nodeId });
    await this._page.keyboard.press("ControlOrMeta+a");
    await this._page.keyboard.insertText(value);
  }
}
