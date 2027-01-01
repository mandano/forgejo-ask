import type ToolPolicyInterface from "../../src/agent/ToolPolicyInterface";
import WorkspaceToolGuard from "../../src/agent/WorkspaceToolGuard";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import TrackedFileLister from "../../src/workingcopy/TrackedFileLister";
import WorkingCopyToolPolicyFactory from "../../src/workingcopy/WorkingCopyToolPolicyFactory";

/** The working-copy tool policy for `folder`, wired the way `WorkingCopyModeContext` does on real git and files. */
export default class CreateWorkingCopyPolicy {
  public run(folder: string): ToolPolicyInterface {
    const files = new NodeFileSystem();
    const lister = new TrackedFileLister(new LocalGitReader(new GitRunner(process.env)));
    const factory = new WorkingCopyToolPolicyFactory(new WorkspaceToolGuard(files), lister, files);
    return factory.create(folder);
  }
}
