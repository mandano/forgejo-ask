import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type SigningRunDto from "./SigningRunDto";

/**
 * A temporary folder with a copy of the signing script, so it never reads the developer's `.env`,
 * and doubles of the programs it calls: both keyring tools read files, and `npm` prints what it got.
 */
export default class SigningWorld {
  private static readonly SCRIPT = "infrastructure/scripts/signing/src/signFirefoxExtension.sh";
  private static readonly ROOT = path.join(import.meta.dirname, "../../../..");
  private readonly _folder: string;

  public constructor() {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-signing-");
    this._folder = fs.mkdtempSync(prefix);
    const source = path.join(SigningWorld.ROOT, SigningWorld.SCRIPT);
    const script = fs.readFileSync(source, "utf8");
    this.write(SigningWorld.SCRIPT, script);
    // Called as `kwallet-query -f <folder> -r <name> <wallet>`.
    this.writeProgram("kwallet-query", `cat "${this._folder}/kwallet/$5/$2/$4"`);
    // Called as `secret-tool lookup service <service> name <name>`.
    this.writeProgram("secret-tool", `cat "${this._folder}/secret-service/$3/$5"`);
    this.writeProgram("npm", 'echo "key=$WEB_EXT_API_KEY secret=$WEB_EXT_API_SECRET"; echo "flags=$IN_CONTAINER_FLAGS"; echo "arguments=$*"');
  }

  public writeEnvFile(text: string): void {
    this.write(".env", text);
  }

  public storeInKWallet(name: string, value: string, wallet = "kdewallet"): void {
    this.write(`kwallet/${wallet}/ForgejoAsk/${name}`, `${value}\n`);
  }

  public storeInSecretService(name: string, value: string): void {
    this.write(`secret-service/forgejo-ask/${name}`, value);
  }

  public run(env: Record<string, string> = {}, args: string[] = []): SigningRunDto {
    const script = path.join(this._folder, SigningWorld.SCRIPT);
    const programs = path.join(this._folder, "bin");
    const result = spawnSync("/bin/sh", [script, ...args], { encoding: "utf8", env: { ...env, PATH: `${programs}:/usr/bin:/bin` } });
    return { exitCode: result.status ?? undefined, output: `${result.stdout}${result.stderr}` };
  }

  public remove(): void {
    fs.rmSync(this._folder, { recursive: true, force: true });
  }

  private writeProgram(name: string, body: string): void {
    const file = this.write(`bin/${name}`, `#!/bin/sh\n${body}\n`);
    fs.chmodSync(file, 0o755);
  }

  private write(name: string, text: string): string {
    const file = path.join(this._folder, name);
    const folder = path.dirname(file);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  }
}
