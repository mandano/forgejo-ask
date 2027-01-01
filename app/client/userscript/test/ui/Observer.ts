/** A `MutationObserver` that watches nothing, for tests that only need the first decoration. */
export default class Observer {
  public constructor(public readonly callback: MutationCallback) {}

  public observe(): void {}

  public disconnect(): void {}

  public takeRecords(): MutationRecord[] {
    return [];
  }
}
