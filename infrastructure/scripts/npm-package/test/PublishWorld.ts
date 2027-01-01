import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type PublishRunDto from "./PublishRunDto";

/**
 * Runs `publish.sh` with a double of `npm` that logs its calls, answers `versioning:version` with
 * `version` and `npm view` with `publishedVersion`, and copies the user config npm would read.
 */
export default class PublishWorld {
  private static readonly SCRIPT = path.join(import.meta.dirname, "../publish.sh");
  private readonly _folder: string;

  public constructor(version: string, publishedVersion = "") {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-publish-");
    this._folder = fs.mkdtempSync(prefix);
    const lines = [
      "#!/bin/sh",
      `echo "$*" >> "${this._folder}/calls"`,
      'case "$*" in',
      `  *versioning:version*) echo "${version}" ;;`,
      `  view*) cp "$NPM_CONFIG_USERCONFIG" "${this._folder}/userconfig"; echo "${publishedVersion}" ;;`,
      "esac",
    ];
    const npm = path.join(this._folder, "npm");
    fs.writeFileSync(npm, `${lines.join("\n")}\n`, { mode: 0o755 });
    fs.writeFileSync(path.join(this._folder, "calls"), "");
  }

  public run(env: Record<string, string>): PublishRunDto {
    const result = spawnSync("/bin/sh", [PublishWorld.SCRIPT], { encoding: "utf8", env: { ...env, PATH: `${this._folder}:/usr/bin:/bin` } });
    const calls = this.read("calls").split("\n");
    return { exitCode: result.status ?? undefined, output: `${result.stdout}${result.stderr}`, publishCalls: calls.filter((call) => call.startsWith("publish")) };
  }

  /** The `.npmrc` the script wrote for npm. */
  public userConfig(): string {
    return this.read("userconfig");
  }

  public remove(): void {
    fs.rmSync(this._folder, { recursive: true, force: true });
  }

  private read(name: string): string {
    const file = path.join(this._folder, name);
    return fs.readFileSync(file, "utf8");
  }
}
