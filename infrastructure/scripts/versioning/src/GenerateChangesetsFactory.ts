import path from "node:path";
import ChooseDiffBases from "./ChooseDiffBases";
import FileSystem from "./FileSystem";
import FindLatestReleaseCommits from "./FindLatestReleaseCommits";
import FindOwningWorkspace from "./FindOwningWorkspace";
import GenerateChangesets from "./GenerateChangesets";
import GitCommand from "./GitCommand";
import IsVersionRelevantFile from "./IsVersionRelevantFile";
import ListBumpedDeliverables from "./ListBumpedDeliverables";
import ListChangedFiles from "./ListChangedFiles";
import ListChangedWorkspaces from "./ListChangedWorkspaces";
import ListDependents from "./ListDependents";
import ListLibraries from "./ListLibraries";
import ListUnreleasedFiles from "./ListUnreleasedFiles";
import ListWorkspaces from "./ListWorkspaces";
import NulSeparatedList from "./NulSeparatedList";
import WriteChangeset from "./WriteChangeset";

/** Wires GenerateChangesets for the repository at `rootDir`. */
export default class GenerateChangesetsFactory {
  public create(rootDir: string): GenerateChangesets {
    const git = new GitCommand(rootDir);
    const fileSystem = new FileSystem();
    const listWorkspaces = new ListWorkspaces(rootDir, fileSystem);
    const workspaces = listWorkspaces.run();
    const findLatestReleaseCommits = new FindLatestReleaseCommits(git);
    const chooseDiffBases = new ChooseDiffBases(findLatestReleaseCommits);
    const list = new NulSeparatedList();
    const listChangedFiles = new ListChangedFiles(git, list);
    const listUnreleasedFiles = new ListUnreleasedFiles(listChangedFiles);
    const findOwningWorkspace = new FindOwningWorkspace(rootDir, workspaces, fileSystem);
    const isVersionRelevantFile = new IsVersionRelevantFile();
    const listChangedWorkspaces = new ListChangedWorkspaces(findOwningWorkspace, isVersionRelevantFile);
    const listLibraries = new ListLibraries(workspaces);
    const listDependents = new ListDependents(workspaces);
    const listBumpedDeliverables = new ListBumpedDeliverables(listLibraries, listDependents);
    const changesetDirectory = path.join(rootDir, ".changeset");
    const writeChangeset = new WriteChangeset(changesetDirectory, fileSystem);

    return new GenerateChangesets(
      chooseDiffBases,
      listUnreleasedFiles,
      listChangedWorkspaces,
      listBumpedDeliverables,
      writeChangeset,
    );
  }
}
