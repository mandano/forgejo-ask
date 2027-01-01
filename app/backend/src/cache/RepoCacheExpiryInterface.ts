export default interface RepoCacheExpiryInterface {
  /** Deletes the cached clones that are due; resolves with how many. */
  sweep(): Promise<number>;
}
