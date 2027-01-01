import type MenuInterface from "../platform/MenuInterface";
import type GmApi from "./GmApi";

/** The script's entries in the userscript manager's menu. */
export default class GmMenu implements MenuInterface {
  public static readonly SETTINGS_COMMAND = "Forgejo Ask: settings";
  public static readonly OPEN_THREADS_COMMAND = "Forgejo Ask: open threads";

  public constructor(private readonly _registerMenuCommand: GmApi["registerMenuCommand"]) {}

  public addSettings(open: () => void): void {
    this._registerMenuCommand(GmMenu.SETTINGS_COMMAND, open);
  }

  public addOpenThreads(open: () => void): void {
    this._registerMenuCommand(GmMenu.OPEN_THREADS_COMMAND, open);
  }
}
