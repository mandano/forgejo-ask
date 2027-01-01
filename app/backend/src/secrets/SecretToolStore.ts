import type CommandSecretReader from "./CommandSecretReader";
import type SecretStoreInterface from "./SecretStoreInterface";

/**
 * Reads secrets through the Secret Service API (KWallet's `ksecretd`, GNOME Keyring) with
 * `secret-tool` from libsecret. Each secret is stored with the attributes
 * `service forgejo-ask name <VARIABLE>`.
 */
export default class SecretToolStore implements SecretStoreInterface {
  public static readonly SERVICE = "forgejo-ask";

  public constructor(private readonly _reader: CommandSecretReader) {}

  public async lookup(name: string): Promise<string | undefined> {
    return this._reader.read(name, "secret-tool", ["lookup", "service", SecretToolStore.SERVICE, "name", name]);
  }
}
