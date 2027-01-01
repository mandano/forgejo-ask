import { createHmac } from "node:crypto";

/**
 * The id of a local clone: an HMAC of its real path, keyed with the shared secret. It stays the
 * same across restarts, but nobody without the secret can tell which path it stands for.
 */
export default class LocalRepoIds {
  public static readonly LENGTH = 32;

  public constructor(private readonly _secret: string) {}

  public of(path: string): string {
    const digest = createHmac("sha256", this._secret).update(path).digest("hex");
    return digest.slice(0, LocalRepoIds.LENGTH);
  }
}
