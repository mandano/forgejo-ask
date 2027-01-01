import { execFileSync } from "node:child_process";
import path from "node:path";
import type VersionLabelDto from "./VersionLabelDto";

/**
 * The version of a browser's extension in this checkout (infrastructure/scripts/versioning/Readme.md).
 * The script is run, not imported: the versioning code lies outside the workspaces. A given version
 * is taken as it is, for a build from a source archive, which has no git history to read it from.
 */
export default class ReadVersion {
  private static readonly SCRIPT = path.join(import.meta.dirname, "../../../../../../infrastructure/scripts/versioning/src/runVersion.ts");

  public constructor(private readonly _given?: string) {}

  public run(workspace: string): VersionLabelDto {
    if (this._given) {
      return { version: this._given, label: this._given };
    }

    const output = execFileSync(process.execPath, ["--import", "tsx", ReadVersion.SCRIPT, workspace, "--label"], { encoding: "utf8" });
    const label = output.trim();
    const [version = label] = label.split("+");
    return { version, label };
  }
}
