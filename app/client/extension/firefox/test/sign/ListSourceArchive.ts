import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import BuildInstructions from "../../src/sign/BuildInstructions";
import SourceArchive from "../../src/sign/SourceArchive";

/** Writes this checkout's source archive to a temporary folder and returns the names of the files in it. */
export default class ListSourceArchive {
  private static readonly ROOT = path.join(import.meta.dirname, "../../../../../..");

  public run(): string[] {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-source-");
    const folder = fs.mkdtempSync(prefix);
    try {
      return this.list(folder);
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }

  private list(folder: string): string[] {
    const file = path.join(folder, "source.zip");
    const instructions = new BuildInstructions();
    const archive = new SourceArchive(ListSourceArchive.ROOT, instructions);
    archive.run(file, "1.2.3");
    const output = execFileSync("unzip", ["-Z1", file], { encoding: "utf8" });
    return output.split("\n").filter((name) => name !== "");
  }
}
