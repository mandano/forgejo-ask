type Writable = {
  write(chunk: string): unknown;
};

/**
 * Writes an SSE comment at a fixed interval while an answer is open. An agent can think for minutes
 * without sending anything. Chrome stops an extension's background after 30 seconds of silence, which
 * ends the answer, and proxies close idle connections. Clients skip comments.
 */
export default class SseKeepAlive {
  public static readonly INTERVAL_MS = 15_000;
  public static readonly COMMENT = ": keep-alive\n\n";

  private _timer: NodeJS.Timeout | undefined;

  public constructor(private readonly _response: Writable) {}

  /** Settles as `answer` does. No comment is written after that, so the caller can end the response. */
  public async during(answer: Promise<void>): Promise<void> {
    this._timer = setInterval(() => this._response.write(SseKeepAlive.COMMENT), SseKeepAlive.INTERVAL_MS);
    await this.waitFor(answer);
  }

  private async waitFor(answer: Promise<void>): Promise<void> {
    try {
      await answer;
    } finally {
      clearInterval(this._timer);
    }
  }
}
