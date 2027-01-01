import type CommandRunnerInterface from "../process/CommandRunnerInterface";

/**
 * Builds the userscript with `npm run build:userscript`, as a release is built, but with the run's
 * Forgejo origin in its `@match` lines and into a file of the run, so `app/client/userscript/dist/` stays.
 */
export default class UserscriptBuild {
  public constructor(
    private readonly _runner: CommandRunnerInterface,
    private readonly _repositoryRoot: string,
  ) {}

  /** The pages the userscript runs on, as in the default build: a PR's files, a PR's commit, a commit, a file view. */
  public matches(origin: string): string[] {
    return [`${origin}/*/*/pulls/*/files*`, `${origin}/*/*/pulls/*/commits/*`, `${origin}/*/*/commit/*`, `${origin}/*/*/src/*`];
  }

  public run(origin: string, outfile: string): void {
    const matches = this.matches(origin);
    this._runner.run("npm", ["run", "--silent", "build:userscript"], {
      cwd: this._repositoryRoot,
      env: { ...process.env, FORGEJO_ASK_MATCH: matches.join(","), FORGEJO_ASK_OUTFILE: outfile },
    });
  }
}
