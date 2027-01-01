/** The platform's private value storage, such as the userscript manager's. Page scripts can't read it. */
export default interface ValueStoreInterface {
  get(key: string): unknown;
  set(key: string, value: string): void;
  remove(key: string): void;
}
