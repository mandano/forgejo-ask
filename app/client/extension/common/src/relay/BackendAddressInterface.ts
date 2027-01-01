/** Where the user's backend is, as the settings say now. */
export default interface BackendAddressInterface {
  /** `undefined` when the settings can't be read. */
  load(): Promise<string | undefined>;
}
