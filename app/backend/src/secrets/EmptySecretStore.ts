import type SecretStoreInterface from "./SecretStoreInterface";

/** No keyring: used inside the container, where the launcher has already filled in the secrets. */
export default class EmptySecretStore implements SecretStoreInterface {
  public async lookup(): Promise<string | undefined> {
    return undefined;
  }
}
