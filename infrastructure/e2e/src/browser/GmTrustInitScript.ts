/**
 * Trusts the Forgejo origin in the shims' GM storage, as if the user had clicked Trust in the
 * userscript's dialog. The trust spec clicks through the dialog itself instead.
 */
export default class GmTrustInitScript {
  /** `SiteTrust.TRUSTED_KEY` in the userscript, which keeps the list as JSON. */
  private static readonly STORAGE_KEY = "__gm:trustedOrigins";

  public source(origin: string): string {
    const originJson = JSON.stringify(origin);
    const key = JSON.stringify(GmTrustInitScript.STORAGE_KEY);
    return `if (location.origin === ${originJson}) {\n  sessionStorage.setItem(${key}, JSON.stringify(JSON.stringify([${originJson}])));\n}\n`;
  }
}
