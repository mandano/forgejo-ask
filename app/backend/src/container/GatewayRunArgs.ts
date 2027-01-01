import GatewaySockets from "../gateway/GatewaySockets";
import ContainerHardening from "./ContainerHardening";
import type ContainerSettings from "./ContainerSettings";

/**
 * The `podman run` arguments for the gateway container, the backend's only connection to anything.
 * It publishes the backend's port on the host's loopback only and reaches the network through pasta.
 * It gets no setting, no secret and none of your folders, only the hosts it may connect to.
 */
export default class GatewayRunArgs {
  /** A link-local address nothing else uses. Pasta answers DNS there by asking the host's resolver. */
  private static readonly DNS = "169.254.1.1";

  public constructor(private readonly _settings: ContainerSettings) {}

  /** `authorities` are the allowed `host:port` pairs. */
  public build(port: number, forwardPorts: number[], authorities: string[]): string[] {
    const network = this.network(forwardPorts);
    return [
      "run",
      "--rm",
      "--name",
      this._settings.name,
      ...ContainerHardening.OPTIONS,
      ...this._settings.options,
      network,
      `--dns=${GatewayRunArgs.DNS}`,
      "--publish",
      `127.0.0.1:${port}:${port}`,
      "--volume",
      `${this._settings.socketVolume}:${GatewaySockets.DIR}`,
      this._settings.image,
      "node",
      "app/backend/dist/gateway.mjs",
      `${port}`,
      ...authorities,
    ];
  }

  /**
   * DNS goes through the host's resolver. Podman would otherwise copy the address of the network's DNS
   * server at start, and the gateway would find no host once a laptop has moved to another network.
   *
   * Pasta forwards each port from the container's loopback to the host's. `-4` keeps `localhost` on
   * IPv4: over IPv6, pasta accepts and then resets the connection when the host port has no IPv6
   * listener. Podman splits the options at commas, so each port gets its own `-T`.
   */
  private network(forwardPorts: number[]): string {
    const options = ["--dns-forward", GatewayRunArgs.DNS];
    if (forwardPorts.length > 0) {
      options.push("-4");
    }

    for (const port of forwardPorts) {
      options.push("-T", `${port}`);
    }

    return `--network=pasta:${options.join(",")}`;
  }
}
