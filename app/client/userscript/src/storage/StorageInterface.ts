/** Key/value storage, normally `localStorage`. */
export default interface StorageInterface {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
}
