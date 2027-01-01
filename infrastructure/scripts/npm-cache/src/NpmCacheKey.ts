import crypto from "node:crypto";

// The key the workflows save and restore ~/.npm under. It hashes package-lock.json without the
// version of the root and of each workspace, which every release commit changes: a key on the
// whole file would save a new copy of ~/.npm (about 350 MB) on the runner's host after every merge.
// Dependencies, their versions and integrity hashes still change the key.
//
// The workflows run this before `npm ci`, with plain node and no tsx, so it keeps to erasable
// TypeScript (no parameter properties) and imports nothing but node's own modules.
export default class NpmCacheKey {
  private readonly _prefix: string;

  public constructor(prefix: string) {
    this._prefix = prefix;
  }

  public run(lockfileText: string): string {
    const lockfile: unknown = JSON.parse(lockfileText);
    const withoutVersions = this.withoutWorkspaceVersions(lockfile);
    const normalized = JSON.stringify(withoutVersions);
    const hash = crypto.createHash("sha256");
    hash.update(normalized);
    const digest = hash.digest("hex");
    return `${this._prefix}${digest}`;
  }

  private withoutWorkspaceVersions(lockfile: unknown): Record<string, unknown> {
    if (!this.isRecord(lockfile)) {
      throw new Error("package-lock.json is not a JSON object");
    }

    const result = this.withoutVersion(lockfile);
    const packages = lockfile.packages;

    if (this.isRecord(packages)) {
      result.packages = this.packagesWithoutWorkspaceVersions(packages);
    }

    return result;
  }

  private packagesWithoutWorkspaceVersions(packages: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const [location, entry] of Object.entries(packages)) {
      const isWorkspace = this.isWorkspaceLocation(location);
      result[location] = isWorkspace && this.isRecord(entry) ? this.withoutVersion(entry) : entry;
    }

    return result;
  }

  // npm keys installed packages by their path under node_modules/; the root ("") and the
  // workspaces (app/backend, …) are the only other entries.
  private isWorkspaceLocation(location: string): boolean {
    return !location.startsWith("node_modules/") && !location.includes("/node_modules/");
  }

  private withoutVersion(entry: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const [name, value] of Object.entries(entry)) {
      if (name !== "version") {
        result[name] = value;
      }
    }

    return result;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
}
