import type SettingsStoreInterface from "./SettingsStoreInterface";

/** Which optional buttons a diff gets, and where the line buttons of a diff or a file view go; every option is off until ticked in the settings. */
export default class ButtonPreferences {
  public constructor(private readonly _settings: SettingsStoreInterface) {}

  /** The "Ask about PR" or "Ask about commit" button above the changed files. */
  public showsPageButton(): boolean {
    const settings = this._settings.load();
    return settings.showPageButton === true;
  }

  /** The "Ask about file" button in each file header of a diff. */
  public showsFileButtons(): boolean {
    const settings = this._settings.load();
    return settings.showFileButtons === true;
  }

  /** The Ask button at the right end of a line, instead of left of the code. */
  public putsLineButtonsAtEnd(): boolean {
    const settings = this._settings.load();
    return settings.lineButtonsAtEnd === true;
  }
}
