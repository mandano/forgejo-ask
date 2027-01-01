import type EgressTargetDto from "./EgressTargetDto";

/**
 * Reads the target of a proxy request, or `undefined` if it has none. Both forms go through `URL`,
 * so a host is always compared in the one spelling `URL` gives it.
 */
export default class EgressTargetParser {
  private static readonly AUTHORITY = /^(?:[^\s/?#@:[\]]+|\[[0-9a-f:.]+\]):\d{1,5}$/i;

  /** `host:port`, the target of a `CONNECT` request. The port is required. */
  public fromAuthority(authority: string | undefined): EgressTargetDto | undefined {
    if (authority === undefined || !EgressTargetParser.AUTHORITY.test(authority)) {
      return undefined;
    }

    return this.fromUrl(`http://${authority}`);
  }

  /** An http(s) URL; without a port, the scheme's default. */
  public fromUrl(raw: string | undefined): EgressTargetDto | undefined {
    const url = raw === undefined ? null : URL.parse(raw);
    if (url === null || (url.protocol !== "http:" && url.protocol !== "https:")) {
      return undefined;
    }

    const defaultPort = url.protocol === "https:" ? 443 : 80;
    const port = url.port === "" ? defaultPort : Number(url.port);
    return { host: url.hostname, port };
  }
}
