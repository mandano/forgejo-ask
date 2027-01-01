import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** A fresh temporary folder per test; `remove()` deletes it in `afterEach`. */
export default class CreateTempDir {
  private readonly _paths: string[] = [];

  public async run(): Promise<string> {
    const prefix = join(tmpdir(), "forgejo-ask-test-");
    const path = await mkdtemp(prefix);
    this._paths.push(path);
    return path;
  }

  public async remove(): Promise<void> {
    for (const path of this._paths.splice(0)) {
      await rm(path, { recursive: true, force: true });
    }
  }
}
