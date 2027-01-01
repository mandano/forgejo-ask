/**
 * Whether an endpoint takes `store: false`. Only OpenAI's own API knows the field; some compatible
 * servers reject fields they don't know, so the others get none.
 */
export default class OpenAiStorePolicy {
  private static readonly OPENAI_HOST = "api.openai.com";

  /** `baseUrl`: the entry's own, or `undefined` for OpenAI's default endpoint. */
  public takesStore(baseUrl: string | undefined): boolean {
    if (baseUrl === undefined) {
      return true;
    }

    const url = new URL(baseUrl);
    return url.hostname === OpenAiStorePolicy.OPENAI_HOST;
  }
}
