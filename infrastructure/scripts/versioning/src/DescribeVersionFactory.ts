import DescribeVersion from "./DescribeVersion";
import FileSystem from "./FileSystem";
import FindOwningWorkspace from "./FindOwningWorkspace";
import GitCommand from "./GitCommand";
import IsVersionRelevantFile from "./IsVersionRelevantFile";
import ListBumpedDeliverables from "./ListBumpedDeliverables";
import ListChangedWorkspaces from "./ListChangedWorkspaces";
import ListDependents from "./ListDependents";
import ListLibraries from "./ListLibraries";
import ListUncommittedFiles from "./ListUncommittedFiles";
import NulSeparatedList from "./NulSeparatedList";
import ReadPackageVersion from "./ReadPackageVersion";
import ReadReleaseTag from "./ReadReleaseTag";
import type Workspace from "./Workspace";

/** Wires DescribeVersion for the repository at `rootDir` and its workspaces. */
export default class DescribeVersionFactory {
  public create(rootDir: string, workspaces: Workspace[]): DescribeVersion {
    const git = new GitCommand(rootDir);
    const fileSystem = new FileSystem();
    const listLibraries = new ListLibraries(workspaces);
    const readPackageVersion = new ReadPackageVersion(rootDir, fileSystem);
    const readReleaseTag = new ReadReleaseTag(readPackageVersion, listLibraries);
    const list = new NulSeparatedList();
    const listUncommittedFiles = new ListUncommittedFiles(git, list);
    const findOwningWorkspace = new FindOwningWorkspace(rootDir, workspaces, fileSystem);
    const isVersionRelevantFile = new IsVersionRelevantFile();
    const listChangedWorkspaces = new ListChangedWorkspaces(findOwningWorkspace, isVersionRelevantFile);
    const listDependents = new ListDependents(workspaces);
    const listBumpedDeliverables = new ListBumpedDeliverables(listLibraries, listDependents);

    return new DescribeVersion(
      git,
      readPackageVersion,
      readReleaseTag,
      listUncommittedFiles,
      listChangedWorkspaces,
      listBumpedDeliverables,
    );
  }
}
