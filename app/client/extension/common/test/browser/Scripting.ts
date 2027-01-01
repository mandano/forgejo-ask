import type ContentScriptDto from "../../src/browser/ContentScriptDto";
import type ScriptingApi from "../../src/browser/ScriptingApi";

/** `chrome.scripting` in memory. As in the browser, registering a known id, updating an unknown one or leaving out matches rejects. */
export default class Scripting implements ScriptingApi {
  public readonly scripts = new Map<string, ContentScriptDto>();
  public failing = false;

  public async getRegisteredContentScripts(filter: { ids: string[] }): Promise<{ id: string }[]> {
    if (this.failing) {
      throw new Error("scripting failed");
    }

    return [...this.scripts.values()].filter((script) => filter.ids.includes(script.id));
  }

  public async registerContentScripts(scripts: ContentScriptDto[]): Promise<void> {
    this.store(scripts, false);
  }

  public async updateContentScripts(scripts: ContentScriptDto[]): Promise<void> {
    this.store(scripts, true);
  }

  public async unregisterContentScripts(filter: { ids: string[] }): Promise<void> {
    for (const id of filter.ids) {
      if (!this.scripts.delete(id)) {
        throw new Error(`Nonexistent script ID '${id}'`);
      }
    }
  }

  /** The match patterns of every registered script. */
  public matches(): string[] {
    return [...this.scripts.values()].flatMap((script) => script.matches);
  }

  private store(scripts: ContentScriptDto[], known: boolean): void {
    for (const script of scripts) {
      if (this.scripts.has(script.id) !== known || script.matches.length === 0) {
        throw new Error(`Invalid script '${script.id}'`);
      }
      this.scripts.set(script.id, script);
    }
  }
}
