export default interface ResolveQueueInterface {
  /** Remembers the session and asks the backend to delete it. */
  add(sessionId: string): Promise<void>;
  /** Asks the backend again for every session it hasn't confirmed yet. */
  flush(): Promise<void>;
}
