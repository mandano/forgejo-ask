import type ChatErrorBodyNormalizer from "./ChatErrorBodyNormalizer";

type FetchFunction = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

/**
 * The `fetch` the `openai` SDK uses for a Chat Completions endpoint. Successful responses pass
 * through untouched; an error response's body is put in OpenAI's shape, so the SDK's error keeps
 * the provider's reason (see `ChatErrorBodyNormalizer`).
 */
export default class ChatErrorFetch {
  public constructor(
    private readonly _fetch: FetchFunction,
    private readonly _normalizer: ChatErrorBodyNormalizer,
  ) {}

  public async fetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const response = await this._fetch(input, init);
    if (response.ok) {
      return response;
    }

    const text = await response.text();
    const body = this._normalizer.normalize(text) ?? text;
    // The body is read and decoded already, so its old length and encoding no longer apply.
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    return new Response(body, { status: response.status, statusText: response.statusText, headers });
  }
}
