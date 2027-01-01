/**
 * Whether a URL is http on this machine, as in the manifest's host permissions. `BackendUrlPolicy`
 * narrows it to the backend's API.
 */
export default class LoopbackUrlPolicy {
  private static readonly HOSTS: readonly string[] = ["127.0.0.1", "localhost"];

  public isAllowed(url: string): boolean {
    if (!URL.canParse(url)) {
      return false;
    }

    const { protocol, hostname } = new URL(url);
    return protocol === "http:" && LoopbackUrlPolicy.HOSTS.includes(hostname);
  }
}
