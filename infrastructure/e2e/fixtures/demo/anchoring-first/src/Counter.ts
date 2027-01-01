export default class Counter {
  private _count = 0;

  public increment(): number {
    this._count += 1;
    return this._count;
  }

  public reset(): void {
    this._count = 0;
  }
}
