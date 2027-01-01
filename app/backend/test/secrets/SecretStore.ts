import type SecretStoreInterface from "../../src/secrets/SecretStoreInterface";

/** A keyring holding fixed secrets; records the names looked up. */
export default class SecretStore implements SecretStoreInterface {
  public readonly lookups: string[] = [];

  public constructor(private readonly _secrets: Record<string, string> = {}) {}

  public async lookup(name: string): Promise<string | undefined> {
    this.lookups.push(name);
    return this._secrets[name];
  }
}
