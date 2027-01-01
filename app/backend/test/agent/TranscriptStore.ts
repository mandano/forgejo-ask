import type TranscriptStoreInterface from "../../src/agent/TranscriptStoreInterface";

/** Transcripts in memory, keyed by session id. */
export default class TranscriptStore implements TranscriptStoreInterface {
  public readonly ids = new Set<string>();

  public constructor(private readonly _failure?: Error) {}

  public async exists(sessionId: string): Promise<boolean> {
    return this.ids.has(sessionId);
  }

  public async remove(sessionId: string): Promise<void> {
    if (this._failure !== undefined) {
      throw this._failure;
    }
    this.ids.delete(sessionId);
  }
}
