import type SecretStoreInterface from "./SecretStoreInterface";

/** Asks each store in turn and returns the first secret found; later stores aren't asked then. */
export default class CascadeSecretStore implements SecretStoreInterface {
  public constructor(private readonly _stores: SecretStoreInterface[]) {}

  public async lookup(name: string): Promise<string | undefined> {
    for (const store of this._stores) {
      const value = await store.lookup(name);
      if (value !== undefined) {
        return value;
      }
    }

    return undefined;
  }
}
