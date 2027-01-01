import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type TrialRunDto from "./TrialRunDto";

/**
 * A temporary folder for `trial.sh`, with a double of `podman`. It keeps containers, volumes and the
 * image as files, and a container runs until its file is gone. The backend's keeps what it read from
 * standard input.
 */
export default class TrialWorld {
  public static readonly SCRIPT = path.join(import.meta.dirname, "../../../src/service/trial.sh");
  private static readonly ANSWERS = {
    FORGEJO_ASK_ALLOWED_ORIGIN: "https://git.example.org",
    FORGEJO_ASK_FORGEJO_TOKEN: "t0ken",
    ANTHROPIC_API_KEY: "sk-key",
  };
  private readonly _folder: string;

  public constructor() {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-trial-");
    this._folder = fs.mkdtempSync(prefix);
    for (const name of ["things", "home"]) {
      fs.mkdirSync(path.join(this._folder, name));
    }
    this.write("calls", "");
    this.write("stdin", "");
    this.write("download/package/package.json", '{\n  "version": "1.2.3"\n}\n');
    const podman = this.write("bin/podman", this.podman());
    fs.chmodSync(podman, 0o755);
  }

  /** A container, volume or image that is there already. */
  public create(name: string): void {
    this.write(`things/${name}`, "");
  }

  /** The build fails, the settings are refused, or the named container ends right after its start. */
  public breakPart(part: "build" | "settings" | "gateway" | "backend"): void {
    this.write(`broken-${part}`, "");
  }

  /** The containers, volumes and images that are there. */
  public things(): string[] {
    return fs.readdirSync(path.join(this._folder, "things")).sort();
  }

  public homeFiles(): string[] {
    return fs.readdirSync(path.join(this._folder, "home"));
  }

  public hasDownload(): boolean {
    return fs.existsSync(path.join(this._folder, "download"));
  }

  /** The variables the backend's container read. */
  public backendInput(): string {
    return this.read("stdin");
  }

  /** Sends `signal` once the trial runs. Without one, the trial has to end by itself. */
  public async run(signal?: NodeJS.Signals, env: Record<string, string> = {}): Promise<TrialRunDto> {
    const child = spawn("/bin/sh", [TrialWorld.SCRIPT, path.join(this._folder, "download")], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...TrialWorld.ANSWERS, ...env, HOME: path.join(this._folder, "home"), PATH: `${this._folder}/bin:/usr/bin:/bin` },
    });
    let output = "";
    let signalled = false;
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8");
      stream.on("data", function (text: string): void {
        output += text;
        if (signal !== undefined && !signalled && output.includes("Ctrl-C ends the trial")) {
          signalled = true;
          child.kill(signal);
        }
      });
    }
    await once(child, "close");
    return { exitCode: child.exitCode ?? undefined, output, calls: this.read("calls") };
  }

  public remove(): void {
    fs.rmSync(this._folder, { recursive: true, force: true });
  }

  private podman(): string {
    const { _folder: folder } = this;
    return `#!/bin/sh
echo "$*" >> "${folder}/calls"
cd "${folder}/things"
case "$*" in
  ps*) ls | grep -E 'gateway|backend' || true ;;
  tag*) touch base ;;
  untag*) rm base ;;
  build*)
    touch build
    if [ -f ../broken-build ]; then exit 1; fi
    rm build; touch image ;;
  "image exists"*trial-base) [ -f base ] ;;
  "image exists"*trial) [ -f image ] ;;
  rmi*) rm image ;;
  "volume exists"*) [ -f "$3" ] ;;
  "volume rm"*) rm "$3" ;;
  rm*) rm -f forgejo-ask-trial-gateway forgejo-ask-trial-backend; case "$*" in *trial-base-working-container*) rm -f build ;; esac ;;
  exec*) [ -f "$2" ] ;;
  *trial.mjs*)
    cat > /dev/null
    if [ -f ../broken-settings ]; then
      printf 'file.mjs:1\\n\\nError: the setting is bad\\n    at load (file.mjs:1)\\n' >&2
      exit 1
    fi
    for part; do :; done
    for argument; do [ "$argument" = "$part" ] || previous=$argument; done
    printf '%s\\n' start "$previous" "an argument with  spaces" ;;
  start*)
    if [ "$2" = backend ]; then cat > ../stdin; fi
    [ ! -f "../broken-$2" ] || exit 1
    touch "forgejo-ask-trial-$2" forgejo-ask-trial-sockets forgejo-ask-trial-data
    while [ -f "forgejo-ask-trial-$2" ]; do sleep 0.05; done ;;
esac
`;
  }

  private read(name: string): string {
    return fs.readFileSync(path.join(this._folder, name), "utf8");
  }

  private write(name: string, text: string): string {
    const file = path.join(this._folder, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  }
}
