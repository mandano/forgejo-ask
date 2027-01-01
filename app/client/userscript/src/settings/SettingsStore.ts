import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type AskSettingsDto from "./AskSettingsDto";
import type SettingsStoreInterface from "./SettingsStoreInterface";
import type ValueStoreInterface from "./ValueStoreInterface";

/**
 * Keeps the backend URL, secret, default mode and model and the button options in the userscript
 * manager's storage, which the page can't read. An option that is off is stored as no value.
 */
export default class SettingsStore implements SettingsStoreInterface {
  public static readonly DEFAULT_URL = `http://127.0.0.1:${AskProtocol.DEFAULT_PORT}`;
  private static readonly URL_KEY = "backendUrl";
  private static readonly SECRET_KEY = "secret";
  private static readonly MODE_KEY = "defaultMode";
  private static readonly MODEL_KEY = "defaultModel";
  private static readonly PAGE_BUTTON_KEY = "showPageButton";
  private static readonly FILE_BUTTONS_KEY = "showFileButtons";
  private static readonly LINE_BUTTONS_AT_END_KEY = "lineButtonsAtEnd";
  private static readonly ON = "true";

  public constructor(
    private readonly _values: ValueStoreInterface,
    private readonly _modes: AskModeGuard,
  ) {}

  public load(): AskSettingsDto {
    const url = this._values.get(SettingsStore.URL_KEY);
    const secret = this._values.get(SettingsStore.SECRET_KEY);
    const storedMode = this._values.get(SettingsStore.MODE_KEY);

    const settings: AskSettingsDto = {
      backendUrl: typeof url === "string" && url !== "" ? url : SettingsStore.DEFAULT_URL,
      secret: typeof secret === "string" ? secret : "",
    };
    const defaultMode = this._modes.check(storedMode);
    if (defaultMode !== undefined) {
      settings.defaultMode = defaultMode;
    }

    const storedModel = this._values.get(SettingsStore.MODEL_KEY);
    if (typeof storedModel === "string" && storedModel !== "") {
      settings.defaultModel = storedModel;
    }

    if (this.isOn(SettingsStore.PAGE_BUTTON_KEY)) {
      settings.showPageButton = true;
    }

    if (this.isOn(SettingsStore.FILE_BUTTONS_KEY)) {
      settings.showFileButtons = true;
    }

    if (this.isOn(SettingsStore.LINE_BUTTONS_AT_END_KEY)) {
      settings.lineButtonsAtEnd = true;
    }

    return settings;
  }

  public save(settings: AskSettingsDto): void {
    const url = settings.backendUrl.replace(/\/+$/, "");
    this._values.set(SettingsStore.URL_KEY, url);
    this._values.set(SettingsStore.SECRET_KEY, settings.secret);
    if (settings.defaultMode === undefined) {
      this._values.remove(SettingsStore.MODE_KEY);
    } else {
      this._values.set(SettingsStore.MODE_KEY, settings.defaultMode);
    }

    if (settings.defaultModel === undefined) {
      this._values.remove(SettingsStore.MODEL_KEY);
    } else {
      this._values.set(SettingsStore.MODEL_KEY, settings.defaultModel);
    }

    this.saveFlag(SettingsStore.PAGE_BUTTON_KEY, settings.showPageButton);
    this.saveFlag(SettingsStore.FILE_BUTTONS_KEY, settings.showFileButtons);
    this.saveFlag(SettingsStore.LINE_BUTTONS_AT_END_KEY, settings.lineButtonsAtEnd);
  }

  private isOn(key: string): boolean {
    return this._values.get(key) === SettingsStore.ON;
  }

  private saveFlag(key: string, on: boolean | undefined): void {
    if (on === true) {
      this._values.set(key, SettingsStore.ON);
    } else {
      this._values.remove(key);
    }
  }
}
