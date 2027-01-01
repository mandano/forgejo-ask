import path from "node:path";
import util from "node:util";
import DescribeVersionFactory from "./DescribeVersionFactory";
import FileSystem from "./FileSystem";
import FindWorkspace from "./FindWorkspace";
import ListWorkspaces from "./ListWorkspaces";

// Entry point: `npm run --silent versioning:version -- <workspace> [--label]`. Prints the version
// of a deliverable built from this checkout (`x.y.z` or `x.y.z.N`, see DescribeVersion), or with
// --label the same with `+dirty` when one of its relevant files has uncommitted changes.
// <workspace> is a package name, a directory or a folder name (`userscript`).

function main(): void {
  const { values, positionals } = util.parseArgs({
    allowPositionals: true,
    options: {
      label: { type: "boolean", default: false },
    },
  });

  const [argument] = positionals;
  if (argument === undefined || positionals.length !== 1) {
    console.error("Usage: runVersion.ts <workspace> [--label]");
    process.exit(1);
  }

  const rootDir = path.join(import.meta.dirname, "..", "..", "..", "..");
  const fileSystem = new FileSystem();
  const listWorkspaces = new ListWorkspaces(rootDir, fileSystem);
  const workspaces = listWorkspaces.run();
  const findWorkspace = new FindWorkspace(workspaces);
  const workspace = findWorkspace.run(argument);
  const factory = new DescribeVersionFactory();
  const describeVersion = factory.create(rootDir, workspaces);
  const description = describeVersion.run(workspace);

  console.log(values.label ? description.label : description.version);
}

main();
