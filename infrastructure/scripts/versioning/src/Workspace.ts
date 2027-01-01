/**
 * An npm workspace listed in the root package.json. `directory` is repository-relative and uses
 * forward slashes (`app/backend`). `dependencies` holds the package names from its `dependencies` and
 * `devDependencies`, so another workspace it imports shows up there by name. A library
 * (`isLibrary`) is only bundled into others and has no version or tag of its own.
 */
type Workspace = {
  directory: string;
  name: string;
  dependencies: string[];
  isLibrary: boolean;
};

export default Workspace;
