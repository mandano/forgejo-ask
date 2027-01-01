import fs from "node:fs";
import path from "node:path";

/** What the agent modes keep in the backend's data folder while a thread is open. */
export default class BackendDataFolder {
  private static readonly FOLDERS = ["claude", "repos", "sessions", "worktrees"];

  public constructor(private readonly _dataDir: string) {}

  /** Every entry of the agent modes' folders, as `<folder>/<name>`; empty once all threads are resolved. */
  public entries(): string[] {
    return BackendDataFolder.FOLDERS.flatMap((folder) => this.entriesOf(folder));
  }

  private entriesOf(folder: string): string[] {
    const directory = path.join(this._dataDir, folder);
    if (!fs.existsSync(directory)) {
      return [];
    }

    const names = fs.readdirSync(directory);
    return names.map((name) => `${folder}/${name}`);
  }
}
