import type HttpProbe from "../process/HttpProbe";
import type Poll from "../process/Poll";
import type ProcessLauncherInterface from "../process/ProcessLauncherInterface";
import type ForgejoCommand from "./ForgejoCommand";

/** Starts `forgejo web` and waits until its health check answers. */
export default class ForgejoServer {
  public constructor(
    private readonly _launcher: ProcessLauncherInterface,
    private readonly _command: ForgejoCommand,
    private readonly _probe: HttpProbe,
    private readonly _poll: Poll,
  ) {}

  public async start(origin: string): Promise<void> {
    const args = this._command.args(["web"]);
    const options = this._command.options();
    this._launcher.start(this._command.binary, args, options);
    const healthz = `${origin}/api/healthz`;
    await this._poll.until(healthz, () => this._probe.isUp(healthz));
  }
}
