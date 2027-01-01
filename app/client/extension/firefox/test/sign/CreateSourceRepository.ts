import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Creates a temporary git repository with a committed `package-lock.json`. The caller deletes the folder. */
export default class CreateSourceRepository {
  public run(): string {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-repository-");
    const folder = fs.mkdtempSync(prefix);
    const lockfile = path.join(folder, "package-lock.json");
    fs.writeFileSync(lockfile, "{}\n");
    const identity = ["-c", "user.name=T", "-c", "user.email=t@example.org", "-c", "commit.gpgsign=false"];
    execFileSync("git", ["init", "--quiet"], { cwd: folder });
    execFileSync("git", ["add", "."], { cwd: folder });
    execFileSync("git", [...identity, "commit", "--quiet", "--message", "test"], { cwd: folder });
    return folder;
  }
}
