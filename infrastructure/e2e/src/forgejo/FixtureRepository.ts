import fs from "node:fs";
import path from "node:path";
import type CommandOptions from "../process/CommandOptions";
import type CommandRunnerInterface from "../process/CommandRunnerInterface";

/**
 * A local git repository built from the committed snapshots under `fixtures/<repository>/`. Each
 * snapshot replaces the working tree and becomes one commit with a fixed author and date, so a
 * fixture's commits have the same hashes in every run.
 */
export default class FixtureRepository {
  private static readonly AUTHOR = "Fixture";
  private static readonly EMAIL = "fixture@example.invalid";
  private static readonly DATE = "2026-01-01T00:00:00Z";

  public constructor(
    private readonly _runner: CommandRunnerInterface,
    private readonly _fixtures: string,
    private readonly _workTree: string,
  ) {}

  public init(): void {
    fs.mkdirSync(this._workTree, { recursive: true });
    this.git(["init", "--quiet", "--initial-branch=main"]);
  }

  public branch(name: string, from: string): void {
    this.git(["checkout", "--quiet", "-B", name, from]);
  }

  /** Replaces the working tree with `fixtures/<snapshot>/` and commits it. */
  public commit(snapshot: string, message: string): void {
    this.clearWorkTree();
    const source = path.join(this._fixtures, snapshot);
    fs.cpSync(source, this._workTree, { recursive: true });
    this.git(["add", "--all"]);
    this.git(["commit", "--quiet", "--message", message]);
  }

  public push(remote: string, branch: string): void {
    this.git(["push", "--quiet", remote, `${branch}:${branch}`]);
  }

  /** Points the remote's branch at a commit of this repository, whatever it pointed at before. */
  public forcePush(remote: string, commit: string, branch: string): void {
    this.git(["push", "--quiet", "--force", remote, `${commit}:refs/heads/${branch}`]);
  }

  public head(): string {
    const output = this.git(["rev-parse", "HEAD"]);
    return output.trim();
  }

  private clearWorkTree(): void {
    const entries = fs.readdirSync(this._workTree);
    for (const entry of entries) {
      if (entry !== ".git") {
        const entryPath = path.join(this._workTree, entry);
        fs.rmSync(entryPath, { recursive: true, force: true });
      }
    }
  }

  private git(args: string[]): string {
    const options: CommandOptions = {
      cwd: this._workTree,
      env: {
        PATH: process.env.PATH,
        HOME: this._workTree,
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_AUTHOR_NAME: FixtureRepository.AUTHOR,
        GIT_AUTHOR_EMAIL: FixtureRepository.EMAIL,
        GIT_AUTHOR_DATE: FixtureRepository.DATE,
        GIT_COMMITTER_NAME: FixtureRepository.AUTHOR,
        GIT_COMMITTER_EMAIL: FixtureRepository.EMAIL,
        GIT_COMMITTER_DATE: FixtureRepository.DATE,
      },
    };
    return this._runner.run("git", args, options);
  }
}
