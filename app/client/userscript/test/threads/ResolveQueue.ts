import type ResolveQueueInterface from "../../src/threads/ResolveQueueInterface";

/** Records the sessions handed over for deletion. */
export default class ResolveQueue implements ResolveQueueInterface {
  public readonly added: string[] = [];
  public flushes = 0;

  public async add(sessionId: string): Promise<void> {
    this.added.push(sessionId);
  }

  public async flush(): Promise<void> {
    this.flushes++;
  }
}
