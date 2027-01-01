/** A promise the test settles from outside. */
export default class Deferred<T> {
  public readonly promise: Promise<T>;
  private _resolve: (value: T) => void = function (): void {};

  public constructor() {
    this.promise = new Promise((resolve) => {
      this._resolve = resolve;
    });
  }

  public resolve(value: T): void {
    this._resolve(value);
  }
}
