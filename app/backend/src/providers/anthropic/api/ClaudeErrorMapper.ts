import Anthropic from "@anthropic-ai/sdk";
import AnswerFailedError from "../../../ask/AnswerFailedError";

/** Maps Claude SDK errors to messages the reviewer can act on. Other errors pass through. */
export default class ClaudeErrorMapper {
  /** `_keyEnv`: the variable the model entry reads its key from, named in the message about bad credentials. */
  public constructor(private readonly _keyEnv: string) {}

  public map(error: unknown): unknown {
    if (error instanceof Anthropic.APIUserAbortError) {
      return error;
    }

    if (error instanceof Anthropic.AuthenticationError) {
      return new AnswerFailedError(`The Claude API rejected the backend's credentials. Check ${this._keyEnv}.`);
    }

    if (error instanceof Anthropic.PermissionDeniedError) {
      return new AnswerFailedError("The Claude API key may not use this model.");
    }

    if (error instanceof Anthropic.RateLimitError) {
      return new AnswerFailedError("The Claude API rate limit was hit. Try again in a moment.");
    }

    if (error instanceof Anthropic.BadRequestError) {
      return new AnswerFailedError("The Claude API rejected the request, for example because the diff is too large.");
    }

    if (error instanceof Anthropic.APIConnectionError) {
      return new AnswerFailedError("The backend could not reach the Claude API.");
    }

    if (error instanceof Anthropic.APIError) {
      return new AnswerFailedError(`The Claude API failed with status ${error.status ?? "unknown"}.`);
    }

    return error;
  }
}
