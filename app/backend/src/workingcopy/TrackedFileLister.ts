import type LocalGitReader from "./LocalGitReader";
import TrackedFiles from "./TrackedFiles";

/** Lists the files git tracks in a working copy (`git ls-files`), which reads the index only. */
export default class TrackedFileLister {
  public constructor(private readonly _git: LocalGitReader) {}

  public async list(folder: string): Promise<TrackedFiles> {
    const output = await this._git.run(folder, ["ls-files", "-z"]);
    const paths = output.split("\0").filter((path) => path !== "");
    return new TrackedFiles(paths);
  }
}
