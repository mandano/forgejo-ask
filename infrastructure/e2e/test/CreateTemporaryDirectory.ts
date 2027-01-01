import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Creates scratch folders for a test and removes all of them in `afterEach`. */
export default class CreateTemporaryDirectory {
  private readonly _created: string[] = [];

  public run(): string {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "forgejo-ask-e2e-test-"));
    this._created.push(directory);
    return directory;
  }

  public remove(): void {
    for (const directory of this._created.splice(0)) {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }
}
