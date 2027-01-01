import type MenuInterface from "userscript/platform/MenuInterface";
import type MessagesApi from "../browser/MessagesApi";
import type MenuCommand from "./MenuCommand";

/** The page's end of the toolbar menu (`ToolbarMenu`): opens the popup the menu asks for. */
export default class ExtensionMenu implements MenuInterface {
  public constructor(private readonly _messages: MessagesApi) {}

  public addSettings(open: () => void): void {
    this.listen("open-settings", open);
  }

  public addOpenThreads(open: () => void): void {
    this.listen("open-threads", open);
  }

  /** The answer tells the menu that the page took the command. */
  private listen(command: MenuCommand, open: () => void): void {
    this._messages.onMessage.addListener(function (message, _sender, respond) {
      if (message === command) {
        open();
        respond(true);
      }
    });
  }
}
