import type BackendConfig from "../config/BackendConfig";
import GatewaySockets from "../gateway/GatewaySockets";
import ContainerHardening from "./ContainerHardening";
import type ContainerSettings from "./ContainerSettings";
import type ProxyEnv from "./ProxyEnv";

/**
 * The `podman run` arguments for the backend container. It has no network at all (`--network=none`):
 * requests come in and go out through the gateway's Unix sockets, which `bridges.mjs` connects to
 * ports on the container's loopback. The data volume is mounted, and each local root read-only at
 * the same path (so clone ids and labels stay the same). Nothing else from the host is.
 */
export default class BackendRunArgs {
  public constructor(
    private readonly _settings: ContainerSettings,
    private readonly _dataVolume: string,
    private readonly _proxyEnv: ProxyEnv,
  ) {}

  public build(config: BackendConfig, envNames: string[]): string[] {
    const args = [
      "run",
      "--rm",
      "--name",
      this._settings.name,
      ...ContainerHardening.OPTIONS,
      ...this._settings.options,
      "--network=none",
      "--volume",
      `${this._dataVolume}:/data`,
      "--volume",
      `${this._settings.socketVolume}:${GatewaySockets.DIR}`,
    ];
    for (const root of config.localRoots) {
      args.push("--volume", `${root}:${root}:ro`);
    }
    for (const name of envNames) {
      args.push("--env", name);
    }
    // After the inherited ones, so these win.
    const proxyVariables = this._proxyEnv.build(config.port);
    for (const [name, value] of Object.entries(proxyVariables)) {
      args.push("--env", `${name}=${value}`);
    }
    args.push(this._settings.image, "node", "--import", "./app/backend/dist/bridges.mjs", "app/backend/dist/main.mjs");
    return args;
  }
}
