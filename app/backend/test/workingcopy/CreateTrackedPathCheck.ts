import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import LazyTrackedFiles from "../../src/workingcopy/LazyTrackedFiles";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import TrackedFileLister from "../../src/workingcopy/TrackedFileLister";
import TrackedPathCheck from "../../src/workingcopy/TrackedPathCheck";

/** The real path check on real git and files, for the working copy in `folder`. */
export default class CreateTrackedPathCheck {
  public run(folder: string): TrackedPathCheck {
    const lister = new TrackedFileLister(new LocalGitReader(new GitRunner(process.env)));
    const tracked = new LazyTrackedFiles(lister, folder);
    return new TrackedPathCheck(new NodeFileSystem(), tracked, folder);
  }
}
