/** Gives the window a size and no scroll offset. linkedom's window reads through to `globalThis`, so call `restore()` in `afterEach`. */
export default class StubViewport {
  private static readonly VALUES = { innerWidth: 1400, innerHeight: 1000, scrollX: 0, scrollY: 0 };

  public run(): void {
    for (const [name, value] of Object.entries(StubViewport.VALUES)) {
      Reflect.set(globalThis, name, value);
    }
  }

  public restore(): void {
    for (const name of Object.keys(StubViewport.VALUES)) {
      Reflect.deleteProperty(globalThis, name);
    }
  }
}
