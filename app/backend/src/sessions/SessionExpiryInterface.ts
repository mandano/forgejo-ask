/** Deletes agent sessions nobody resolved once they are unused for too long. */
export default interface SessionExpiryInterface {
  /** Resolves with the number of sessions deleted. */
  sweep(): Promise<number>;
}
