import type Workspace from "../src/Workspace";
import CreateCommit from "./CreateCommit";
import CreateGitRepository from "./CreateGitRepository";
import CreateRootPackageJson from "./CreateRootPackageJson";
import CreateWorkspaceFiles from "./CreateWorkspaceFiles";

/**
 * A git repository shaped like this one, with an initial commit and the workspaces below `app/`:
 * the library `shared`, the deliverables `backend` (depends on `shared`) and `userscript`
 * (dev-depends on `shared`, has a `build.ts`), a library `extension` that depends on `shared` and on
 * the deliverable `userscript`, and the deliverable `chrome` that depends on `extension`. `remove()` deletes every repository it
 * made, in `afterEach`.
 */
export default class CreateMonorepo {
  public static readonly SHARED: Workspace = { directory: "app/shared", name: "@x/shared", dependencies: [], isLibrary: true };
  public static readonly BACKEND: Workspace = {
    directory: "app/backend",
    name: "@x/backend",
    dependencies: ["@x/shared"],
    isLibrary: false,
  };
  public static readonly USERSCRIPT: Workspace = {
    directory: "app/client/userscript",
    name: "@x/userscript",
    dependencies: ["@x/shared"],
    isLibrary: false,
  };
  public static readonly EXTENSION: Workspace = {
    directory: "app/client/extension/common",
    name: "@x/extension",
    dependencies: ["@x/shared", "@x/userscript"],
    isLibrary: true,
  };
  public static readonly CHROME: Workspace = {
    directory: "app/client/extension/chrome",
    name: "@x/chrome",
    dependencies: ["@x/extension"],
    isLibrary: false,
  };

  private readonly _createGitRepository = new CreateGitRepository();
  private readonly _createWorkspaceFiles = new CreateWorkspaceFiles();
  private readonly _createRootPackageJson = new CreateRootPackageJson();
  private readonly _createCommit = new CreateCommit();

  public run(): string {
    const repository = this._createGitRepository.run();
    const workspaces = [
      CreateMonorepo.SHARED,
      CreateMonorepo.BACKEND,
      CreateMonorepo.USERSCRIPT,
      CreateMonorepo.EXTENSION,
      CreateMonorepo.CHROME,
    ];
    const directories = workspaces.map(CreateMonorepo.directory);
    this._createRootPackageJson.run(repository, directories);
    this._createWorkspaceFiles.run(repository, CreateMonorepo.SHARED, { "src/Protocol.ts": "export {};\n" }, "0.0.0");
    this._createWorkspaceFiles.run(repository, CreateMonorepo.BACKEND, { "src/main.ts": "export {};\n" });
    this._createWorkspaceFiles.run(repository, CreateMonorepo.USERSCRIPT, {
      "src/main.ts": "export {};\n",
      "build.ts": "export {};\n",
    });
    this._createWorkspaceFiles.run(repository, CreateMonorepo.EXTENSION, { "src/Panel.ts": "export {};\n" }, "0.0.0");
    this._createWorkspaceFiles.run(repository, CreateMonorepo.CHROME, { "src/main.ts": "export {};\n" });
    this._createCommit.run(repository, "chore: initial",{ ".changeset/README.md": "changesets\n" });
    return repository;
  }

  public remove(): void {
    this._createGitRepository.remove();
  }

  private static directory(workspace: Workspace): string {
    return workspace.directory;
  }
}
