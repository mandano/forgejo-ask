import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type InstallRunDto from "./InstallRunDto";

/**
 * A temporary home folder for `install.sh`, with doubles of `podman`, `systemctl` and `id`. The
 * podman double keeps the secrets as files and runs the fetch for real, with a double of `npm`. That
 * packs a package whose `forgejo-ask.sh` only prints what it was called with. Its release has a build
 * attestation, which the double of cosign accepts until the release is forged.
 */
export default class InstallWorld {
  /** The version of the package that every release holds. */
  public static readonly VERSION = "1.2.3";
  private static readonly SCRIPT = path.join(import.meta.dirname, "../../../../install.sh");
  private readonly _folder: string;

  /** `podmanVersion` and `pasta` are what `podman` says about itself. */
  public constructor(podmanVersion = "4.9.3", pasta = "/usr/bin/pasta") {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-install-");
    this._folder = fs.mkdtempSync(prefix);
    for (const name of ["home", "secrets", "tmp", "fetched"]) {
      fs.mkdirSync(path.join(this._folder, name));
    }
    this.write("calls", "");
    this.write("attestation", "{}\n");
    this.write("archive/package/package.json", `{\n  "name": "forgejo-ask",\n  "version": "${InstallWorld.VERSION}"\n}\n`);
    this.write("archive/package/app/backend/service/forgejo-ask.sh", 'echo "activated: $1"; stat -c "mode %a" "$0"\n');
    this.write(
      "archive/package/app/backend/service/trial.sh",
      'echo "tried: $FORGEJO_ASK_ALLOWED_ORIGIN $FORGEJO_ASK_FORGEJO_TOKEN $ANTHROPIC_API_KEY"; ls "$1"; rm -rf "$1"\n',
    );
    this.writeProgram("systemctl", "");
    this.writeProgram("id", "echo 1000");
    this.writeProgram(
      "podman",
      `
echo "$*" >> "${this._folder}/calls"
case "$*" in
  version*) echo "${podmanVersion}" ;;
  *UIDMap*) echo 2 ;;
  *Pasta*) echo "${pasta}" ;;
  "secret inspect"*) for name; do :; done; cat "${this._folder}/secrets/$name" ;;
  "secret create"*) cat > "${this._folder}/secrets/$3" ;;
  *verify-blob-attestation*) [ ! -f "${this._folder}/forged" ] ;;
  *sigstore.json*) cat "${this._folder}/attestation" ;;
  "image exists"*) exit 1 ;;
  run*) while [ "$1" != sh ]; do shift; done; cd "${this._folder}/fetched" && "$@" ;;
esac`,
    );
    this.writeProgram("npm", `echo "npm $*" >> "${this._folder}/calls"; tar -czf forgejo-ask-0.tgz -C "${this._folder}/archive" package`);
  }

  /** As on a computer that starts its services with something else. */
  public removeSystemd(): void {
    this.writeProgram("systemctl", "exit 1");
  }

  /** As a release from before the attestations. */
  public removeAttestation(): void {
    fs.rmSync(path.join(this._folder, "attestation"));
  }

  /** The release's package is no longer the one its workflow built. */
  public forgeRelease(): void {
    this.write("forged", "");
  }

  public storeSecret(name: string, value: string): void {
    this.write(`secrets/forgejo-ask-${name}`, value);
  }

  public writeSettings(text: string): void {
    this.write("home/.config/forgejo-ask/settings.env", text);
  }

  public settings(): string | undefined {
    return this.read("home/.config/forgejo-ask/settings.env");
  }

  public secret(name: string): string | undefined {
    return this.read(`secrets/forgejo-ask-${name}`);
  }

  /** The names of everything the script stored: files in the home folder and secrets. */
  public stored(): string[] {
    const home = fs.readdirSync(path.join(this._folder, "home"), { recursive: true, encoding: "utf8" });
    return [...home, ...fs.readdirSync(path.join(this._folder, "secrets"))];
  }

  /** Files the script forgot in the temporary folder. */
  public temporaryFiles(): string[] {
    return fs.readdirSync(path.join(this._folder, "tmp"));
  }

  /** `answers` are typed in one after the other, `args` are the script's. */
  public run(answers: readonly string[], env: Record<string, string> = {}, args: readonly string[] = []): InstallRunDto {
    const input = answers.map((answer) => `${answer}\n`).join("");
    const result = spawnSync("/bin/sh", [InstallWorld.SCRIPT, ...args], {
      encoding: "utf8",
      input,
      env: { ...env, HOME: path.join(this._folder, "home"), TMPDIR: path.join(this._folder, "tmp"), PATH: `${this._folder}/bin:/usr/bin:/bin` },
    });
    return { exitCode: result.status ?? undefined, output: `${result.stdout}${result.stderr}`, calls: this.read("calls") ?? "" };
  }

  public remove(): void {
    fs.rmSync(this._folder, { recursive: true, force: true });
  }

  private writeProgram(name: string, body: string): void {
    const file = this.write(`bin/${name}`, `#!/bin/sh\n${body}\n`);
    fs.chmodSync(file, 0o755);
  }

  private read(name: string): string | undefined {
    const file = path.join(this._folder, name);
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined;
  }

  private write(name: string, text: string): string {
    const file = path.join(this._folder, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  }
}
