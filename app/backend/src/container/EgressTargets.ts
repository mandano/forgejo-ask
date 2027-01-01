import type BackendConfig from "../config/BackendConfig";
import type ModelEndpoints from "../models/ModelEndpoints";

/**
 * The URLs of everything the backend's container has to reach: the models' endpoints and, when a
 * mode uses git (`checkout`, `working-copy`), each Forgejo. The gateway allows their hosts only.
 */
export default class EgressTargets {
  public constructor(private readonly _endpoints: ModelEndpoints) {}

  public urls(config: BackendConfig): string[] {
    const urls = this._endpoints.urls(config.models);
    const usesGit = config.modes.some((mode) => mode !== "diff");
    if (usesGit) {
      for (const instance of config.forgejo.all) {
        urls.push(instance.url);
      }
    }

    return urls;
  }

  /** The URLs' `host:port`, each once, as the gateway takes them. */
  public authorities(urls: string[]): string[] {
    const authorities: string[] = [];
    for (const raw of urls) {
      const url = new URL(raw);
      const defaultPort = url.protocol === "https:" ? "443" : "80";
      const authority = `${url.hostname}:${url.port || defaultPort}`;
      if (!authorities.includes(authority)) {
        authorities.push(authority);
      }
    }

    return authorities;
  }
}
