import type ThreadRelocationInterface from "../../src/app/ThreadRelocationInterface";

/** Counts how often it was run. */
export default class ThreadRelocation implements ThreadRelocationInterface {
  public runs = 0;

  public run(): Promise<void> {
    this.runs++;
    return Promise.resolve();
  }
}
