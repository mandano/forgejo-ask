import { mkdir } from "node:fs/promises";
import { join } from "node:path";

/** Creates each folder below `root` with an empty `.git` folder, which is all the scanner looks for. */
export default class CreateRepoFolders {
  public async run(root: string, folders: string[]): Promise<void> {
    for (const folder of folders) {
      await mkdir(join(root, folder, ".git"), { recursive: true });
    }
  }
}
