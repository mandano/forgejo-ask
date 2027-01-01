/** What UserscriptInjector needs of a Playwright browser context. */
export default interface InitScriptTargetInterface {
  /** Playwright resolves to a handle that removes the script; the injector keeps every script. */
  addInitScript(script: { content: string }): Promise<unknown>;
}
