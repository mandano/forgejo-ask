import type ContentScriptDto from "../browser/ContentScriptDto";
import type ScriptingApi from "../browser/ScriptingApi";
import type SitePatterns from "./SitePatterns";

/** Registers the content script on the given sites and nowhere else. */
export default class SiteScripts {
  public static readonly SCRIPT_ID = "forgejo-ask";
  public static readonly SCRIPT_FILE = "content.js";

  public constructor(
    private readonly _scripting: ScriptingApi,
    private readonly _patterns: SitePatterns,
  ) {}

  public async apply(origins: string[]): Promise<void> {
    const filter = { ids: [SiteScripts.SCRIPT_ID] };
    const registered = await this._scripting.getRegisteredContentScripts(filter);
    const isRegistered = registered.length > 0;
    if (origins.length === 0) {
      // A script without a match can't be registered.
      return isRegistered ? this._scripting.unregisterContentScripts(filter) : undefined;
    }

    const script = this.script(origins);
    return isRegistered ? this._scripting.updateContentScripts([script]) : this._scripting.registerContentScripts([script]);
  }

  /** Two ports of one host give the same patterns, which are listed once. */
  private script(origins: string[]): ContentScriptDto {
    const patterns = origins.flatMap((origin) => this._patterns.pages(origin));
    const unique = new Set(patterns);
    return {
      id: SiteScripts.SCRIPT_ID,
      matches: [...unique],
      js: [SiteScripts.SCRIPT_FILE],
      runAt: "document_idle",
      persistAcrossSessions: true,
    };
  }
}
