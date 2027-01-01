import path from "node:path";
import type FileSystemInterface from "../src/FileSystemInterface";

type ChangesetConfig = {
  ignore: string[];
  changedFilePatterns: string[];
};

/** The string lists of `.changeset/config.json` that the versioning has to agree with. */
export default class ReadChangesetConfig {
  public constructor(
    private readonly _rootDir: string,
    private readonly _fileSystem: FileSystemInterface,
  ) {}

  public run(): ChangesetConfig {
    const file = path.join(this._rootDir, ".changeset", "config.json");
    const text = this._fileSystem.readText(file);
    const config: unknown = JSON.parse(text);
    const ignore = this.stringList(config, "ignore");
    const changedFilePatterns = this.stringList(config, "changedFilePatterns");
    return { ignore, changedFilePatterns };
  }

  private stringList(config: unknown, field: string): string[] {
    if (typeof config !== "object" || config === null) {
      throw new Error(".changeset/config.json is not an object");
    }

    const value: unknown = Reflect.get(config, field);
    if (!Array.isArray(value)) {
      throw new Error(`.changeset/config.json has no list "${field}"`);
    }

    const list: string[] = [];
    for (const entry of value) {
      if (typeof entry !== "string") {
        throw new Error(`.changeset/config.json "${field}" holds a non-string`);
      }

      list.push(entry);
    }

    return list;
  }
}
