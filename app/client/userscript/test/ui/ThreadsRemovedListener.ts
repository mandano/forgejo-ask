import type ThreadsRemovedListenerInterface from "../../src/ui/ThreadsRemovedListenerInterface";

/** Records the keys of every removal it is told about. */
export default class ThreadsRemovedListener implements ThreadsRemovedListenerInterface {
  public readonly removed: string[][] = [];

  public onThreadsRemoved(keys: string[]): void {
    this.removed.push(keys);
  }
}
