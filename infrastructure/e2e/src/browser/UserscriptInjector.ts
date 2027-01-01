import fs from "node:fs";
import type GmSettingsDto from "./GmSettingsDto";
import type GmSettingsInitScript from "./GmSettingsInitScript";
import type InitScriptTargetInterface from "./InitScriptTargetInterface";
import type UserscriptInitScript from "./UserscriptInitScript";

/**
 * Does what a userscript manager does for a browser context: the GM shims first, then (optionally)
 * preset settings, then the built userscript on the pages it matches. Init scripts run in the
 * order they were added, on every page of the context.
 */
export default class UserscriptInjector {
  public constructor(
    private readonly _settingsScript: GmSettingsInitScript,
    private readonly _userscriptScript: UserscriptInitScript,
    private readonly _shimsPath: string,
  ) {}

  public async inject(context: InitScriptTargetInterface, userscriptPath: string, origin: string, settings: GmSettingsDto | undefined): Promise<void> {
    const shims = fs.readFileSync(this._shimsPath, "utf8");
    await context.addInitScript({ content: shims });
    if (settings !== undefined) {
      const preset = this._settingsScript.source(origin, settings);
      await context.addInitScript({ content: preset });
    }

    const userscript = fs.readFileSync(userscriptPath, "utf8");
    const gated = this._userscriptScript.source(userscript);
    await context.addInitScript({ content: gated });
  }
}
