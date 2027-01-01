/** Runs tasks with the same key one after another, so git never works on one repository twice at once. */
export default class KeyedLock {
  private readonly _tails = new Map<string, Promise<unknown>>();

  public async run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this._tails.get(key) ?? Promise.resolve();
    const result = previous.then(task, task);
    const tail = result.then(KeyedLock.ignore, KeyedLock.ignore);
    this._tails.set(key, tail);

    const value = await result;
    this.forget(key, tail);
    return value;
  }

  private forget(key: string, tail: Promise<unknown>): void {
    if (this._tails.get(key) === tail) {
      this._tails.delete(key);
    }
  }

  private static ignore(): void {}
}
