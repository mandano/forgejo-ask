import type GmSettingsDto from "./GmSettingsDto";

/**
 * Presets the userscript's settings in the shims' GM storage, on the Forgejo origin only, as if
 * they had been typed into the settings popup. The settings spec types them itself instead.
 */
export default class GmSettingsInitScript {
  public source(origin: string, settings: GmSettingsDto): string {
    const originJson = JSON.stringify(origin);
    const lines = [
      `if (location.origin === ${originJson}) {`,
      this.setLine("backendUrl", settings.backendUrl),
      this.setLine("secret", settings.secret),
    ];
    // The userscript stores a ticked button as "true" and an unticked one as no value.
    if (settings.showPageButton === true) {
      lines.push(this.setLine("showPageButton", "true"));
    }

    if (settings.showFileButtons === true) {
      lines.push(this.setLine("showFileButtons", "true"));
    }

    lines.push("}", "");
    return lines.join("\n");
  }

  private setLine(key: string, value: string): string {
    const storageKey = JSON.stringify(`__gm:${key}`);
    const valueJson = JSON.stringify(value);
    return `  sessionStorage.setItem(${storageKey}, JSON.stringify(${valueJson}));`;
  }
}
