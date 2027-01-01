export default interface ThreadsRemovedListenerInterface {
  /** Threads were deleted outside the page's own panel; `keys` are their storage keys. */
  onThreadsRemoved(keys: string[]): void;
}
