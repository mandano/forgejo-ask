import type ContainerServiceLines from "./ContainerServiceLines";
import ServiceNames from "./ServiceNames";
import type UnitQuoting from "./UnitQuoting";

/**
 * The gateway's systemd unit, the one that is enabled. It counts as started once its proxy answers,
 * so the backend's unit, which waits for that, never starts too early. It only wants the backend:
 * bound to each other, a crash of either would stop both for good.
 */
export default class GatewayUnit {
  /** Gives up when podman has ended (`$MAINPID`), or systemd would wait for its whole start timeout. */
  private static readonly WAIT =
    `until podman exec ${ServiceNames.GATEWAY_CONTAINER} node app/backend/dist/gatewayProbe.mjs 2>/dev/null; ` +
    'do kill -0 "$MAINPID" || exit 1; sleep 0.2; done';

  public constructor(
    private readonly _serviceLines: ContainerServiceLines,
    private readonly _quoting: UnitQuoting,
  ) {}

  public build(podmanArgs: readonly string[]): string {
    const service = this._serviceLines.build(ServiceNames.GATEWAY_CONTAINER, podmanArgs);
    const wait = this._quoting.argument(GatewayUnit.WAIT);
    const lines = [
      "[Unit]",
      "Description=Forgejo Ask: the backend's gateway to the network",
      `Wants=${ServiceNames.BACKEND_UNIT}`,
      "",
      "[Service]",
      ...service,
      `ExecStartPost=/bin/sh -c ${wait}`,
      "",
      "[Install]",
      "WantedBy=default.target",
      "",
    ];
    return lines.join("\n");
  }
}
