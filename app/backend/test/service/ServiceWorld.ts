import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type ServiceRunDto from "./ServiceRunDto";

/**
 * A temporary home folder for `forgejo-ask.sh`, with doubles of `podman`, `systemctl` and
 * `journalctl`. The podman double keeps secrets and images as files, prints a line as the unit, and
 * refuses the settings when they contain `bad`. Like podman 4.9, it replaces no missing secret. An image's id is its version. One whose tag is in `broken` never comes up.
 * The fetch runs for real, with a double of `npm` that packs what was published. A published version
 * has a build attestation, which the double of cosign accepts until the release is forged.
 */
export default class ServiceWorld {
  public static readonly SCRIPT = path.join(import.meta.dirname, "../../src/service/forgejo-ask.sh");
  private static readonly IMAGE = "localhost/forgejo-ask-service";
  private readonly _folder: string;

  public constructor() {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-service-");
    this._folder = fs.mkdtempSync(prefix);
    for (const name of ["secrets", "images", "tmp", "fetched"]) {
      fs.mkdirSync(path.join(this._folder, name));
    }
    this.write("calls", "");
    this.write("broken", "");
    this.write("state", "active\n");
    this.writeProgram("podman", this.podman());
    this.writeProgram("systemctl", `case "$*" in *is-active*) cat "${this._folder}/state" ;; esac`);
    this.writeProgram("journalctl", "");
    this.writeProgram("npm", `tar -czf forgejo-ask-0.tgz -C "${this._folder}/published" package`);
    this.writeProgram("sleep", "");
  }

  /** As install.sh leaves it, with version 1.0.0 running. */
  public install(): void {
    this.write("home/.config/forgejo-ask/settings.env", "FORGEJO_ASK_ALLOWED_ORIGIN=https://one.example.org\n");
    this.write("home/.config/forgejo-ask/registry", "https://registry.example.org\n");
    this.write("home/.config/forgejo-ask/image", `${ServiceWorld.IMAGE}:1.0.0\n`);
    this.write("home/.config/systemd/user/forgejo-ask-gateway.service", "old gateway\n");
    this.write("home/.config/systemd/user/forgejo-ask-backend.service", "old backend\n");
    this.write("home/.local/bin/forgejo-ask", "old command\n");
    this.write("images/1.0.0", "");
    this.storeSecret("ANTHROPIC_API_KEY", "key");
  }

  /** An unpacked npm package, to be given to `activate`. */
  public createPackage(version: string): string {
    return this.writePackage(`package-${version}`, version);
  }

  /** What `npm pack` downloads, from wherever it is asked to. */
  public publish(version: string): void {
    this.writePackage("published/package", version);
    this.write("attestation", "{}\n");
  }

  /** As a release from before the attestations. */
  public removeAttestation(): void {
    fs.rmSync(path.join(this._folder, "attestation"));
  }

  /** The release's package is no longer the one its workflow built. */
  public forgeRelease(): void {
    this.write("forged", "");
  }

  /** As after an installation from the releases on GitHub. */
  public forgetRegistry(): void {
    fs.rmSync(path.join(this._folder, "home/.config/forgejo-ask/registry"));
  }

  /** The image of this version starts, but its backend never answers. */
  public breakVersion(version: string): void {
    this.write("broken", version);
  }

  /** What `systemctl is-active` says about both units. */
  public setUnitState(state: string): void {
    this.write("state", `${state}\n`);
  }

  public storeSecret(name: string, value: string): void {
    this.write(`secrets/forgejo-ask-${name}`, value);
  }

  public secret(name: string): string | undefined {
    return this.read(`secrets/forgejo-ask-${name}`);
  }

  public writeSettings(text: string): void {
    this.write("home/.config/forgejo-ask/settings.env", text);
  }

  /** A file below the home folder. */
  public homeFile(name: string): string | undefined {
    return this.read(path.join("home", name));
  }

  /** Every file left in the home folder, and every secret and image. */
  public leftOver(): string[] {
    const found: string[] = [];
    for (const folder of ["home", "secrets", "images"]) {
      const entries = fs.readdirSync(path.join(this._folder, folder), { recursive: true, withFileTypes: true });
      const files = entries.filter((entry) => entry.isFile());
      found.push(...files.map((entry) => entry.name));
    }

    return found.sort();
  }

  /** Files the script forgot in the temporary folder. */
  public temporaryFiles(): string[] {
    return fs.readdirSync(path.join(this._folder, "tmp"));
  }

  public run(args: readonly string[], input = ""): ServiceRunDto {
    this.write("calls", "");
    const env = {
      HOME: path.join(this._folder, "home"),
      TMPDIR: path.join(this._folder, "tmp"),
      PATH: `${this._folder}/bin:/usr/bin:/bin`,
    };
    const result = spawnSync("/bin/sh", [ServiceWorld.SCRIPT, ...args], { encoding: "utf8", input, env });
    const calls = (this.read("calls") ?? "").split("\n").filter((call) => call !== "");
    return { exitCode: result.status ?? undefined, output: `${result.stdout}${result.stderr}`, calls };
  }

  public remove(): void {
    fs.rmSync(this._folder, { recursive: true, force: true });
  }

  private podman(): string {
    const { _folder: folder } = this;
    return `
case "$*" in
  "secret ls"*) ls "${folder}/secrets" ;;
  "secret inspect"*) for name; do :; done; cat "${folder}/secrets/$name" ;;
  "secret create --replace"*) [ -f "${folder}/secrets/$4" ] && cat > "${folder}/secrets/$4" ;;
  "secret create"*) cat > "${folder}/secrets/$3" ;;
  "secret rm"*) rm "${folder}/secrets/$3" ;;
  *verify-blob-attestation*) [ ! -f "${folder}/forged" ] ;;
  *sigstore.json*) cat "${folder}/attestation" ;;
  "image exists"*) exit 1 ;;
  "rmi ghcr.io/"*) ;;
  *"npm pack"*) while [ "$1" != sh ]; do shift; done; cd "${folder}/fetched" && "$@" ;;
  "volume exists"*) exit 0 ;;
  "images --filter"*) ls "${folder}/images" ;;
  images*) echo "\${4##*:}" ;;
  build*) touch "${folder}/images/\${3##*:}" ;;
  rmi*) rm "${folder}/images/\${3##*:}" ;;
  *units.mjs*)
    if grep -q bad "$HOME/.config/forgejo-ask/settings.env"; then
      printf 'file.mjs:1\\n\\nError: the setting is bad\\n    at load (file.mjs:1)\\n' >&2
      exit 1
    fi
    echo "$*" | sed 's/.*units.mjs //' ;;
  exec*) ! grep -qx ".*:$(cat "${folder}/broken")" "$HOME/.config/systemd/user/forgejo-ask-backend.service" ;;
esac`;
  }

  private writePackage(folder: string, version: string): string {
    this.write(`${folder}/package.json`, `{\n  "name": "forgejo-ask",\n  "version": "${version}"\n}\n`);
    const script = fs.readFileSync(ServiceWorld.SCRIPT, "utf8");
    this.write(`${folder}/app/backend/service/forgejo-ask.sh`, script);
    return path.join(this._folder, folder);
  }

  private writeProgram(name: string, body: string): void {
    const file = this.write(`bin/${name}`, `#!/bin/sh\necho "${name} $*" >> "${this._folder}/calls"\n${body}\n`);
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
