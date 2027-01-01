/** Where secrets live outside `.env`, such as the desktop keyring. */
export default interface SecretStoreInterface {
  /** The secret stored under the variable's name, or `undefined` if there is none. */
  lookup(name: string): Promise<string | undefined>;
}
