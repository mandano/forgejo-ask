import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** A new empty temporary folder. `remove()` deletes every folder it made, in `afterEach`. */
export default class CreateTemporaryDirectory {
  private readonly _directories: string[] = [];

  public run(): string {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-versioning-");
    const directory = fs.mkdtempSync(prefix);
    this._directories.push(directory);
    return directory;
  }

  public remove(): void {
    for (const directory of this._directories.splice(0)) {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }
}
