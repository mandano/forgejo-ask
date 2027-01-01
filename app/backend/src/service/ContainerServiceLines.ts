import type UnitQuoting from "./UnitQuoting";

/**
 * The `[Service]` lines both units share: podman in the foreground, started again whenever it ends.
 * The container is also removed by name, because a killed podman leaves it running, and
 * `KillMode=mixed` keeps systemd from signalling the processes podman still needs for that.
 */
export default class ContainerServiceLines {
  /** For `podman run`. podman's own log would put every line into the journal a second time. */
  public static readonly RUN_OPTIONS: readonly string[] = ["--log-driver=none"];

  public constructor(private readonly _quoting: UnitQuoting) {}

  public build(containerName: string, podmanArgs: readonly string[]): string[] {
    const start = this.podman(podmanArgs);
    const remove = this.podman(["rm", "-f", "-i", containerName]);
    return ["Type=exec", `ExecStart=${start}`, `ExecStop=${remove}`, `ExecStopPost=${remove}`, "KillMode=mixed", "Restart=always", "RestartSec=5"];
  }

  private podman(args: readonly string[]): string {
    const quoted = args.map((arg) => this._quoting.argument(arg));
    return `podman ${quoted.join(" ")}`;
  }
}
