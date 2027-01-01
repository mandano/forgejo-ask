import type InitScriptTargetInterface from "../../src/browser/InitScriptTargetInterface";

/** Records the init scripts added to it, in order. */
export default class InitScriptTarget implements InitScriptTargetInterface {
  public readonly scripts: string[] = [];

  public async addInitScript(script: { content: string }): Promise<void> {
    this.scripts.push(script.content);
  }
}
