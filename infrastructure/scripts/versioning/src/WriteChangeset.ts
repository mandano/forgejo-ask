import path from "node:path";
import type FileSystemInterface from "./FileSystemInterface";

/**
 * Writes `.changeset/auto-<id>.md` with a patch bump per package and an empty summary (no
 * changelog, see `.changeset/config.json`). Returns the file's path.
 */
export default class WriteChangeset {
  public constructor(
    private readonly _changesetDirectory: string,
    private readonly _fileSystem: FileSystemInterface,
  ) {}

  public run(id: string, packageNames: Set<string>): string {
    const file = path.join(this._changesetDirectory, `auto-${id}.md`);
    const content = this.content(packageNames);
    this._fileSystem.writeText(file, content);
    return file;
  }

  private content(packageNames: Set<string>): string {
    const lines = ["---"];
    const sortedNames = [...packageNames].sort();

    for (const name of sortedNames) {
      lines.push(`"${name}": patch`);
    }

    lines.push("---", "", "");
    return lines.join("\n");
  }
}
