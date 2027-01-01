type FetchCall = {
  url: string;
  init: RequestInit | undefined;
};

/**
 * A `fetch` double: records each call and answers with the next of the given responses (the last
 * one repeats). A response of `undefined` makes the call reject, as a refused connection does.
 */
export default class CreateFetch {
  public readonly calls: FetchCall[] = [];

  /** The call at the index; throws when there was none, so a test needs no optional chaining. */
  public callAt(index: number): FetchCall {
    const call = this.calls[index];
    if (call === undefined) {
      throw new Error(`fetch was not called at index ${index}`);
    }

    return call;
  }

  public run(responses: (() => Response | undefined)[]): typeof fetch {
    const calls = this.calls;
    return async function (input: string | URL | Request, init?: RequestInit): Promise<Response> {
      calls.push({ url: String(input), init });
      const index = Math.min(calls.length - 1, responses.length - 1);
      const respond = responses[index];
      const response = respond === undefined ? undefined : respond();
      if (response === undefined) {
        throw new TypeError("fetch failed");
      }

      return response;
    };
  }
}
