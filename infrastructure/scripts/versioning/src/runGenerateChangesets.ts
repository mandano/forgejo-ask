import path from "node:path";
import util from "node:util";
import GenerateChangesetsFactory from "./GenerateChangesetsFactory";
import GitCommand from "./GitCommand";

// Entry point: `npm run versioning:generate-changesets -- --before <rev> [--after <rev>]`.
// An empty or all-zero --before falls back to <after>^ (ChooseDiffBases); it only matters until
// the first release commit exists.

function main(): void {
  const { values } = util.parseArgs({
    options: {
      before: { type: "string" },
      after: { type: "string", default: "HEAD" },
    },
  });

  if (values.before === undefined) {
    console.error("Usage: runGenerateChangesets.ts --before <rev> [--after <rev>]");
    process.exit(1);
  }

  const rootDir = path.join(import.meta.dirname, "..", "..", "..", "..");
  const git = new GitCommand(rootDir);
  const afterOutput = git.run(["rev-parse", values.after]);
  const headOutput = git.run(["rev-parse", "HEAD"]);
  if (afterOutput.trim() !== headOutput.trim()) {
    // Workspaces and file ownership are read from the working tree, not from <after>.
    console.warn(`Warning: --after ${values.after} is not HEAD; workspaces are read from the checkout.`);
  }

  const factory = new GenerateChangesetsFactory();
  const generateChangesets = factory.create(rootDir);
  const shortOutput = git.run(["rev-parse", "--short", values.after]);
  const shortSha = shortOutput.trim();
  const file = generateChangesets.run(values.before, values.after, shortSha);

  if (file === undefined) {
    console.log("No version-relevant changes, no changeset written.");
    return;
  }

  const relativeFile = path.relative(rootDir, file);
  console.log(`Wrote ${relativeFile}`);
}

main();
