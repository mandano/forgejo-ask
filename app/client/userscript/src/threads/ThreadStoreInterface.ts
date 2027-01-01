import type StoredThreadDto from "./StoredThreadDto";
import type ThreadDto from "./ThreadDto";

export default interface ThreadStoreInterface {
  load(key: string): ThreadDto | undefined;
  save(key: string, thread: ThreadDto): void;
  /** Deletes the thread completely. */
  remove(key: string): void;
  /** Every readable thread whose key starts with `prefix`. */
  list(prefix: string): StoredThreadDto[];
  /** Every key that starts with `prefix`, including entries that can't be read as threads. */
  keys(prefix: string): string[];
}
