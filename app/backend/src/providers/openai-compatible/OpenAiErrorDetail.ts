import OpenAI from "openai";

/**
 * The provider's own short reason for a failed call, for the backend log only, so a cause like a
 * missing plan or credit can be read there. Left out for `400` and `422`, whose reason may quote
 * the request (code from the diff), and for `401`, whose reason may quote part of the key.
 */
export default class OpenAiErrorDetail {
  private static readonly MAX_LENGTH = 300;
  private static readonly WITHHELD: readonly number[] = [400, 401, 422];

  public describe(error: unknown): string | undefined {
    if (!(error instanceof OpenAI.APIError) || error instanceof OpenAI.APIConnectionError) {
      return undefined;
    }

    if (error.status !== undefined && OpenAiErrorDetail.WITHHELD.includes(error.status)) {
      return undefined;
    }

    const line = error.message.replace(/\s+/g, " ").trim();
    if (line.length <= OpenAiErrorDetail.MAX_LENGTH) {
      return line;
    }

    return `${line.slice(0, OpenAiErrorDetail.MAX_LENGTH)}…`;
  }
}
