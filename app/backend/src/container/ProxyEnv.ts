/**
 * The variables that lead every request of the backend's container to the gateway: Node's `fetch`
 * and the SDKs (`NODE_USE_ENV_PROXY`), Claude Code, and git, which reads `http_proxy` in lower case
 * only. There is no `NO_PROXY`, because a `localhost` URL means the host's loopback here too.
 */
export default class ProxyEnv {
  private static readonly PROXY_PORT = 3128;

  /** `port` is the backend's own, which the proxy's must differ from. */
  public build(port: number): Record<string, string> {
    const proxyPort = port === ProxyEnv.PROXY_PORT ? ProxyEnv.PROXY_PORT + 1 : ProxyEnv.PROXY_PORT;
    const url = `http://127.0.0.1:${proxyPort}`;
    return {
      FORGEJO_ASK_PORT: `${port}`,
      FORGEJO_ASK_PROXY_PORT: `${proxyPort}`,
      NODE_USE_ENV_PROXY: "1",
      HTTP_PROXY: url,
      HTTPS_PROXY: url,
      http_proxy: url,
      https_proxy: url,
    };
  }
}
