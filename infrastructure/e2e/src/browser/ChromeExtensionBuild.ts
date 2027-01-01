import type CommandRunnerInterface from "../process/CommandRunnerInterface";

/**
 * Builds the Chrome extension with `npm run build:chrome-extension`, as a release is built, but into a
 * folder of the run, so `app/client/extension/chrome/dist/` stays.
 */
export default class ChromeExtensionBuild {
  public constructor(
    private readonly _runner: CommandRunnerInterface,
    private readonly _repositoryRoot: string,
  ) {}

  public run(outputFolder: string): void {
    this._runner.run("npm", ["run", "--silent", "build:chrome-extension"], {
      cwd: this._repositoryRoot,
      env: { ...process.env, FORGEJO_ASK_OUTDIR: outputFolder },
    });
  }
}
