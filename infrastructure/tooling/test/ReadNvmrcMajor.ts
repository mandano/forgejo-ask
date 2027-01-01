import type ReadRepositoryFile from "./ReadRepositoryFile";

/** Reads the project's Node major version from `.nvmrc`, the one place it is decided. */
export default class ReadNvmrcMajor {
  public constructor(private readonly _files: ReadRepositoryFile) {}

  public run(): number {
    const text = this._files.run(".nvmrc");
    const match = /^(\d+)\s*$/.exec(text);
    if (match === null) {
      throw new Error(`.nvmrc should hold only a major version, found "${text.trim()}"`);
    }

    return Number(match[1]);
  }
}
