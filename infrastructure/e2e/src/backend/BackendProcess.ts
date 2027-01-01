import type Poll from "../process/Poll";
import type PortProbe from "../process/PortProbe";
import type ProcessLauncherInterface from "../process/ProcessLauncherInterface";
import type BackendEnvironment from "./BackendEnvironment";
import type BackendSettings from "./BackendSettings";

/** Runs the built backend (`app/backend/dist/main.mjs`), as a user would, and waits until it listens. */
export default class BackendProcess {
  public constructor(
    private readonly _launcher: ProcessLauncherInterface,
    private readonly _environment: BackendEnvironment,
    private readonly _probe: PortProbe,
    private readonly _poll: Poll,
    private readonly _bundle: string,
  ) {}

  /** Returns the backend's base URL, as the userscript's settings take it. */
  public async start(settings: BackendSettings): Promise<string> {
    const env = this._environment.build(settings, process.env.PATH);
    this._launcher.start(process.execPath, [this._bundle], { cwd: settings.dataDir, env });
    await this._poll.until(`the backend on port ${settings.port}`, () => this._probe.isOpen(settings.port));
    return `http://127.0.0.1:${settings.port}`;
  }
}
