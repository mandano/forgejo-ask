import type DiffFileDto from "./DiffFileDto";

/** Finds a file of the parsed diff by its new path, or by its old path for a deleted file. */
export default class DiffFileFinder {
  public find(files: DiffFileDto[], filePath: string): DiffFileDto | undefined {
    for (const file of files) {
      if (file.newPath === filePath) {
        return file;
      }
    }

    for (const file of files) {
      if (file.oldPath === filePath) {
        return file;
      }
    }

    return undefined;
  }
}
