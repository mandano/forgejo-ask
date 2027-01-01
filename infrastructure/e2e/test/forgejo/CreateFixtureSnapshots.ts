import fs from "node:fs";
import path from "node:path";
import type CreateTemporaryDirectory from "../CreateTemporaryDirectory";

/**
 * A fixtures folder with two snapshots: `main` (`src/a.txt`, `old.txt`) and `feature` (a changed
 * `src/a.txt`, no `old.txt`).
 */
export default class CreateFixtureSnapshots {
  public constructor(private readonly _createTemporaryDirectory: CreateTemporaryDirectory) {}

  public run(): string {
    const fixtures = this._createTemporaryDirectory.run();
    fs.mkdirSync(path.join(fixtures, "main", "src"), { recursive: true });
    fs.writeFileSync(path.join(fixtures, "main", "src", "a.txt"), "one\n");
    fs.writeFileSync(path.join(fixtures, "main", "old.txt"), "old\n");
    fs.mkdirSync(path.join(fixtures, "feature", "src"), { recursive: true });
    fs.writeFileSync(path.join(fixtures, "feature", "src", "a.txt"), "two\n");
    return fixtures;
  }
}
