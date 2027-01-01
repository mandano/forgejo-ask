import fs from "node:fs";
import path from "node:path";
import type CheckOwnCodeOnly from "./CheckOwnCodeOnly";
import type CreateManifests from "./CreateManifests";
import FindLockedPackage from "./FindLockedPackage";
import JsonObject from "./JsonObject";
import type ListPackageImports from "./ListPackageImports";
import type ReadLockedPackages from "./ReadLockedPackages";
import SelectRuntimePackages from "./SelectRuntimePackages";

/**
 * Writes the folder that is published as `forgejo-ask`. The bundles keep their path
 * (`app/backend/dist/`), so the container's commands are the same as in an image built from a checkout.
 */
export default class StageBackendPackage {
  public static readonly BUNDLES: readonly string[] = ["main.mjs", "gateway.mjs", "bridges.mjs", "gatewayProbe.mjs", "units.mjs", "trial.mjs"];
  /** What runs on the user's machine around the image: how it is built, the `forgejo-ask` command and the trial. */
  public static readonly SERVICE_FILES: readonly string[] = ["Containerfile", "forgejo-ask.sh", "trial.sh"];
  private static readonly WORKSPACE = "app/backend";
  private static readonly README = "infrastructure/scripts/npm-package/PackageReadme.md";

  public constructor(
    private readonly _rootDir: string,
    private readonly _readLockedPackages: ReadLockedPackages,
    private readonly _listPackageImports: ListPackageImports,
    private readonly _checkOwnCodeOnly: CheckOwnCodeOnly,
    private readonly _createManifests: CreateManifests,
  ) {}

  /** Replaces `targetDir`. The backend must be built already. */
  public run(targetDir: string): void {
    const bundles = this.checkedBundles();
    const names = this._listPackageImports.run(bundles);
    const lockfile = this.read("package-lock.json");
    const locked = this._readLockedPackages.run(lockfile);
    const findLockedPackage = new FindLockedPackage(locked);
    const selectRuntimePackages = new SelectRuntimePackages(locked, findLockedPackage);
    const packages = selectRuntimePackages.run(StageBackendPackage.WORKSPACE, names);
    const { version, engines } = this.workspaceManifest();
    const { packageJson, shrinkwrap } = this._createManifests.run(version, engines, names, packages);

    fs.rmSync(targetDir, { recursive: true, force: true });
    const distDir = path.join(targetDir, StageBackendPackage.WORKSPACE, "dist");
    fs.mkdirSync(distDir, { recursive: true });
    for (const bundle of bundles) {
      this.copy(bundle, distDir, path.basename(bundle));
    }

    const serviceDir = path.join(targetDir, StageBackendPackage.WORKSPACE, "service");
    fs.mkdirSync(serviceDir);
    for (const name of StageBackendPackage.SERVICE_FILES) {
      const file = path.join(this._rootDir, StageBackendPackage.WORKSPACE, "src/service", name);
      this.copy(file, serviceDir, name);
    }

    for (const name of ["LICENSE", "LICENSE-EXCEPTION.md"]) {
      const file = path.join(this._rootDir, name);
      this.copy(file, targetDir, name);
    }

    const readme = path.join(this._rootDir, StageBackendPackage.README);
    this.copy(readme, targetDir, "README.md");
    this.writeJson(targetDir, "package.json", packageJson);
    this.writeJson(targetDir, "npm-shrinkwrap.json", shrinkwrap);
  }

  private checkedBundles(): string[] {
    const files: string[] = [];
    for (const name of StageBackendPackage.BUNDLES) {
      const relative = `${StageBackendPackage.WORKSPACE}/dist/${name}`;
      const bundle = this.read(relative);
      this._checkOwnCodeOnly.run(name, bundle);
      const file = path.join(this._rootDir, relative);
      files.push(file);
    }

    return files;
  }

  private workspaceManifest(): { version: string; engines: Record<string, unknown> } {
    const source = `${StageBackendPackage.WORKSPACE}/package.json`;
    const text = this.read(source);
    const { version, engines } = JsonObject.parse(text, source);
    if (typeof version !== "string" || !JsonObject.is(engines)) {
      throw new Error(`${source} needs a version and engines`);
    }

    return { version, engines };
  }

  private read(relative: string): string {
    const file = path.join(this._rootDir, relative);
    return fs.readFileSync(file, "utf8");
  }

  private copy(source: string, targetDir: string, name: string): void {
    const target = path.join(targetDir, name);
    fs.copyFileSync(source, target);
  }

  private writeJson(targetDir: string, name: string, content: Record<string, unknown>): void {
    const target = path.join(targetDir, name);
    const json = JSON.stringify(content, undefined, 2);
    fs.writeFileSync(target, `${json}\n`);
  }
}
