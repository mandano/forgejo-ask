/**
 * Counts up from zero.
 */
export default class Counter {
  private _count = 0;

  public increment(): number {
    this._count += 1;
    return this._count;
  }
}
