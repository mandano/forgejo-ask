import OpenAI from "openai";
import AnswerFailedError from "../../ask/AnswerFailedError";
import type LoggerInterface from "../../logging/LoggerInterface";
import type OpenAiErrorDetail from "./OpenAiErrorDetail";
import UnreadableChatContentError from "./UnreadableChatContentError";

/**
 * Maps `openai` SDK errors to messages the reviewer can act on, naming the model's label, never its
 * URL, since the messages reach the browser. The provider's own reason goes to the backend log
 * only (see `OpenAiErrorDetail`). Other errors pass through.
 */
export default class OpenAiErrorMapper {
  private static readonly PAYMENT_REQUIRED = 402;

  public constructor(
    private readonly _label: string,
    /** The variable the entry reads its key from; `undefined` when it sends none. */
    private readonly _keyEnv: string | undefined,
    private readonly _detail: OpenAiErrorDetail,
    private readonly _logger: LoggerInterface,
  ) {}

  public map(error: unknown): unknown {
    if (error instanceof OpenAI.APIUserAbortError) {
      return error;
    }

    if (error instanceof UnreadableChatContentError) {
      return new AnswerFailedError(`The API for "${this._label}" sent part of the answer in a form the backend can't read, so the answer was stopped instead of shown with text missing.`);
    }

    this.logDetail(error);
    if (error instanceof OpenAI.AuthenticationError) {
      return new AnswerFailedError(this.credentialsMessage());
    }

    // Also what Mistral answers for a model the key's workspace may not use.
    if (error instanceof OpenAI.PermissionDeniedError) {
      return new AnswerFailedError(`The API for "${this._label}" refused access. The key or its account may not be allowed to use this model; check the provider's console.`);
    }

    if (error instanceof OpenAI.APIError && error.status === OpenAiErrorMapper.PAYMENT_REQUIRED) {
      return new AnswerFailedError(`The API for "${this._label}" asks for payment. Add credit or a plan in the provider's console.`);
    }

    if (error instanceof OpenAI.NotFoundError) {
      return new AnswerFailedError(`The API for "${this._label}" doesn't know this model. Check its model and baseUrl in FORGEJO_ASK_MODELS.`);
    }

    if (error instanceof OpenAI.RateLimitError) {
      return new AnswerFailedError(`The API for "${this._label}" hit its rate limit. Try again in a moment.`);
    }

    if (error instanceof OpenAI.BadRequestError || error instanceof OpenAI.UnprocessableEntityError) {
      return new AnswerFailedError(`The API for "${this._label}" rejected the request, for example because the diff is too large for the model.`);
    }

    if (error instanceof OpenAI.APIConnectionError) {
      return new AnswerFailedError(`The backend could not reach the API for "${this._label}".`);
    }

    if (error instanceof OpenAI.APIError) {
      return new AnswerFailedError(`The API for "${this._label}" failed with status ${error.status ?? "unknown"}.`);
    }

    return error;
  }

  private logDetail(error: unknown): void {
    const detail = this._detail.describe(error);
    if (detail !== undefined) {
      this._logger.error(`"${this._label}": the provider said: ${detail}`, OpenAiErrorMapper.name);
    }
  }

  private credentialsMessage(): string {
    if (this._keyEnv === undefined) {
      return `The API for "${this._label}" asks for a key, but its entry in FORGEJO_ASK_MODELS sends none (keyEnv).`;
    }

    return `The API for "${this._label}" rejected the backend's credentials. Check ${this._keyEnv}.`;
  }
}
