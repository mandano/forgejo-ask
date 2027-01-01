import type BackendConfig from "../config/BackendConfig";
import BackendRunArgs from "./BackendRunArgs";
import type EgressTargets from "./EgressTargets";
import GatewayRunArgs from "./GatewayRunArgs";
import LoopbackPorts from "./LoopbackPorts";
import type PairNames from "./PairNames";
import ProxyEnv from "./ProxyEnv";

/** The `podman run` arguments of the gateway and the backend for one image and one set of names. */
export default class PairRunArgs {
  public constructor(
    private readonly _config: BackendConfig,
    private readonly _targets: EgressTargets,
    private readonly _image: string,
    private readonly _names: PairNames,
  ) {}

  /** `options` are further `podman run` options. */
  public gateway(options: readonly string[]): string[] {
    const urls = this._targets.urls(this._config);
    const authorities = this._targets.authorities(urls);
    const forwardPorts = new LoopbackPorts().find(urls);
    const { gateway, socketVolume } = this._names;
    const runArgs = new GatewayRunArgs({ image: this._image, name: gateway, socketVolume, options });
    return runArgs.build(this._config.port, forwardPorts, authorities);
  }

  /** `envNames` are the variables podman passes on from its own environment. */
  public backend(options: readonly string[], envNames: string[]): string[] {
    const { backend, socketVolume, dataVolume } = this._names;
    const settings = { image: this._image, name: backend, socketVolume, options };
    const runArgs = new BackendRunArgs(settings, dataVolume, new ProxyEnv());
    return runArgs.build(this._config, envNames);
  }
}
