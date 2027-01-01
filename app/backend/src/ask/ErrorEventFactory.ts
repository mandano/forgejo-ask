import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type LoggerInterface from "../logging/LoggerInterface";
import AnswerFailedError from "./AnswerFailedError";
import AnswerRefusedError from "./AnswerRefusedError";

/** Turns a failure while answering into the `error` event for the browser, and logs it. */
export default class ErrorEventFactory {
  public constructor(private readonly _logger: LoggerInterface) {}

  public create(error: unknown, signal: AbortSignal): StreamEventDto {
    if (signal.aborted) {
      return { type: "error", message: "aborted" };
    }

    if (error instanceof AnswerRefusedError || error instanceof AnswerFailedError) {
      this._logger.error(error.message, ErrorEventFactory.name);
      return { type: "error", message: error.message };
    }

    const name = error instanceof Error ? error.name : typeof error;
    this._logger.error(`unexpected ${name} while answering`, ErrorEventFactory.name);
    return { type: "error", message: "The backend failed while answering. See its log." };
  }
}
