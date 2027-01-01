import FakeMessagesApi from "./FakeMessagesApi";
import type FakeScriptDto from "./FakeScriptDto";
import type RecordedRequestDto from "./RecordedRequestDto";

/** Reads what the fake Messages API recorded and tells it what to answer, from a spec's process (the fake runs in the global setup's). */
export default class FakeApiClient {
  public constructor(
    private readonly _fetch: typeof fetch,
    private readonly _fakeApiUrl: string,
  ) {}

  public async requests(): Promise<RecordedRequestDto[]> {
    const response = await this._fetch(`${this._fakeApiUrl}${FakeMessagesApi.REQUESTS_PATH}`);
    if (!response.ok) {
      throw new Error(`The fake Messages API answered ${response.status}`);
    }

    const body: unknown = await response.json();
    if (!Array.isArray(body)) {
      throw new Error("The fake Messages API answered its requests with no list");
    }

    return body.map((item: unknown) => this.request(item));
  }

  /** Replaces the answer and the tool calls for every question from now on. */
  public async script(script: FakeScriptDto): Promise<void> {
    const body = JSON.stringify(script);
    const response = await this._fetch(`${this._fakeApiUrl}${FakeMessagesApi.SCRIPT_PATH}`, { method: "PUT", body });
    if (!response.ok) {
      throw new Error(`The fake Messages API refused the script: ${response.status}`);
    }
  }

  private request(item: unknown): RecordedRequestDto {
    if (typeof item !== "object" || item === null) {
      throw new Error("The fake Messages API recorded a request that is no object");
    }

    const method: unknown = Reflect.get(item, "method");
    const url: unknown = Reflect.get(item, "url");
    const headers: unknown = Reflect.get(item, "headers");
    if (typeof method !== "string" || typeof url !== "string" || typeof headers !== "object" || headers === null) {
      throw new Error("The fake Messages API recorded a request without method, url or headers");
    }

    const body: unknown = Reflect.get(item, "body");
    const headerValues = this.headers(headers);
    return { method, url, headers: headerValues, body };
  }

  private headers(headers: object): RecordedRequestDto["headers"] {
    const values: RecordedRequestDto["headers"] = {};
    for (const [name, value] of Object.entries(headers)) {
      if (typeof value === "string" || (Array.isArray(value) && value.every((part) => this.isText(part)))) {
        values[name] = value;
      }
    }

    return values;
  }

  private isText(value: unknown): value is string {
    return typeof value === "string";
  }
}
