import GitCommand from "../src/GitCommand";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";

/**
 * An empty git repository on branch `main` in a new temporary folder, with a local committer
 * identity and signing turned off. `remove()` deletes every repository it made, in `afterEach`.
 */
export default class CreateGitRepository {
  private readonly _createTemporaryDirectory = new CreateTemporaryDirectory();

  public run(): string {
    const directory = this._createTemporaryDirectory.run();
    const git = new GitCommand(directory);
    git.run(["init", "--quiet", "--initial-branch=main"]);
    git.run(["config", "user.name", "Test"]);
    git.run(["config", "user.email", "test@example.invalid"]);
    git.run(["config", "commit.gpgsign", "false"]);
    git.run(["config", "tag.gpgsign", "false"]);
    return directory;
  }

  public remove(): void {
    this._createTemporaryDirectory.remove();
  }
}
