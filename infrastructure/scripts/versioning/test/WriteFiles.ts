import fs from "node:fs";
import path from "node:path";

/** Writes the given repository-relative files, or deletes those whose content is `undefined`. */
export default class WriteFiles {
  public run(repository: string, files: Record<string, string | undefined>): void {
    for (const [file, content] of Object.entries(files)) {
      this.apply(repository, file, content);
    }
  }

  private apply(repository: string, file: string, content: string | undefined): void {
    const absoluteFile = path.join(repository, file);
    if (content === undefined) {
      fs.rmSync(absoluteFile);
      return;
    }

    const folder = path.dirname(absoluteFile);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(absoluteFile, content);
  }
}
