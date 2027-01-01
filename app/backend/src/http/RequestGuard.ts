import { createHash, timingSafeEqual } from "node:crypto";

type HeaderValue = string | string[] | undefined;

/**
 * Checks the shared secret and the Origin of a request.
 * `GM_xmlhttpRequest` runs in the userscript manager, which sends no Origin or an extension
 * Origin, so those are allowed besides the Forgejo origins. Web pages can't fake either.
 * The secret is the actual protection; the Origin check stops other sites early.
 */
export default class RequestGuard {
  private static readonly EXTENSION_SCHEMES = ["chrome-extension://", "moz-extension://", "safari-web-extension://"];

  public constructor(
    private readonly _secret: string,
    private readonly _allowedOrigins: readonly string[],
  ) {}

  public isOriginAllowed(origin: HeaderValue): boolean {
    if (origin === undefined) {
      return true;
    }

    if (typeof origin !== "string") {
      return false;
    }

    if (this._allowedOrigins.includes(origin)) {
      return true;
    }

    for (const scheme of RequestGuard.EXTENSION_SCHEMES) {
      if (origin.startsWith(scheme)) {
        return true;
      }
    }

    return false;
  }

  public isSecretValid(secret: HeaderValue): boolean {
    if (typeof secret !== "string") {
      return false;
    }

    // Hash both sides so the comparison takes the same time whatever the lengths are.
    const expected = this.digest(this._secret);
    const actual = this.digest(secret);
    return timingSafeEqual(expected, actual);
  }

  private digest(value: string): Buffer {
    return createHash("sha256").update(value).digest();
  }
}
