/**
 * The host ports the gateway must reach on its own loopback: those of the URLs that point at this
 * machine (`localhost`, `127.0.0.1`, `[::1]`). Pasta forwards them to the host, so the backend
 * inside uses the same URLs as outside, and the clones' remotes still match the Forgejo URL.
 */
export default class LoopbackPorts {
  private static readonly LOOPBACK_HOSTS: readonly string[] = ["localhost", "127.0.0.1", "[::1]"];

  public find(urls: string[]): number[] {
    const ports: number[] = [];
    for (const raw of urls) {
      const port = this.portOf(raw);
      if (port !== undefined && !ports.includes(port)) {
        ports.push(port);
      }
    }

    return ports;
  }

  private portOf(raw: string): number | undefined {
    const url = new URL(raw);
    if (!LoopbackPorts.LOOPBACK_HOSTS.includes(url.hostname)) {
      return undefined;
    }

    if (url.port !== "") {
      return Number(url.port);
    }

    return url.protocol === "https:" ? 443 : 80;
  }
}
