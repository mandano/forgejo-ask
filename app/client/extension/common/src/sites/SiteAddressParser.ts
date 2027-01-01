/** Reads the site from the address the user typed or pasted, such as a page's URL. */
export default class SiteAddressParser {
  private static readonly PROTOCOLS: readonly string[] = ["http:", "https:"];

  /** The address's origin, or `undefined` without `http://` or `https://`, since guessing one could name another site. */
  public parse(text: string): string | undefined {
    const address = text.trim();
    if (!URL.canParse(address)) {
      return undefined;
    }

    const url = new URL(address);
    // `URL` allows a `*` in the host, which would turn the site's match pattern into one for many hosts.
    const isSite = SiteAddressParser.PROTOCOLS.includes(url.protocol) && !url.hostname.includes("*");
    return isSite ? url.origin : undefined;
  }
}
