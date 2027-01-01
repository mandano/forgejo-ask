import path from "node:path";
import FileSystem from "./FileSystem";
import GitCommand from "./GitCommand";
import ListLibraries from "./ListLibraries";
import ListMissingReleaseTags from "./ListMissingReleaseTags";
import ListWorkspaces from "./ListWorkspaces";
import ReadPackageVersion from "./ReadPackageVersion";
import ReadReleaseTag from "./ReadReleaseTag";

// Entry point: `npm run versioning:verify-tags`, right after `npx changeset git-tag`, which exits
// 0 even when it created no tag. Exits 1 and lists the missing tags when a deliverable's version
// has none.

function main(): void {
  const rootDir = path.join(import.meta.dirname, "..", "..", "..", "..");
  const fileSystem = new FileSystem();
  const listWorkspaces = new ListWorkspaces(rootDir, fileSystem);
  const workspaces = listWorkspaces.run();
  const listLibraries = new ListLibraries(workspaces);
  const readPackageVersion = new ReadPackageVersion(rootDir, fileSystem);
  const readReleaseTag = new ReadReleaseTag(readPackageVersion, listLibraries);
  const git = new GitCommand(rootDir);
  const listMissingReleaseTags = new ListMissingReleaseTags(workspaces, readReleaseTag, git);
  const missing = listMissingReleaseTags.run();

  if (missing.length === 0) {
    console.log("Every deliverable's version has its release tag.");
    return;
  }

  const list = missing.join(", ");
  console.error(`Missing release tags: ${list}`);
  process.exit(1);
}

main();
