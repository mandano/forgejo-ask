import fs from "node:fs";
import path from "node:path";

export default class ReadRepositoryFile {
  private static readonly _root = path.join(import.meta.dirname, "..", "..", "..");

  public run(relativePath: string): string {
    const absolutePath = path.join(ReadRepositoryFile._root, relativePath);
    return fs.readFileSync(absolutePath, "utf8");
  }

  public list(relativeFolder: string): string[] {
    const absoluteFolder = path.join(ReadRepositoryFile._root, relativeFolder);
    const names = fs.readdirSync(absoluteFolder);
    return names.sort();
  }

  /**
   * Repository-relative paths of the files with the given extension anywhere below the folder,
   * leaving out `node_modules` and `dist` folders.
   */
  public listBelow(relativeFolder: string, extension: string): string[] {
    const absoluteFolder = path.join(ReadRepositoryFile._root, relativeFolder);
    const names = fs.readdirSync(absoluteFolder, { recursive: true, encoding: "utf8" });
    const files: string[] = [];
    for (const name of names) {
      const segments = name.split(path.sep);
      const generated = segments.includes("node_modules") || segments.includes("dist");
      if (!generated && name.endsWith(extension)) {
        const file = path.posix.join(relativeFolder, ...segments);
        files.push(file);
      }
    }

    return files.sort();
  }
}
