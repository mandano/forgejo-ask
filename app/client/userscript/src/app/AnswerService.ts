import type AskClientInterface from "../backend/AskClientInterface";
import type AskListenerInterface from "../backend/AskListenerInterface";
import type AskRequestSourceInterface from "./AskRequestSourceInterface";
import type LeaveWarningInterface from "./LeaveWarningInterface";
import type QuestionDto from "./QuestionDto";

/**
 * Gathers the page's context for a question settled by `QuestionSettler` (the PR's or commit's diff,
 * or the viewed file) and streams the backend's answer to a listener. Until the answer has settled
 * (done, failed or aborted), leaving the page asks for confirmation first.
 */
export default class AnswerService {
  public constructor(
    private readonly _requests: AskRequestSourceInterface,
    private readonly _client: AskClientInterface,
    private readonly _leaveWarning: LeaveWarningInterface,
  ) {}

  public async ask(question: QuestionDto, listener: AskListenerInterface, signal: AbortSignal): Promise<void> {
    this._leaveWarning.begin();
    return this.askUntilSettled(question, listener, signal);
  }

  private async askUntilSettled(question: QuestionDto, listener: AskListenerInterface, signal: AbortSignal): Promise<void> {
    try {
      return await this.send(question, listener, signal);
    } finally {
      this._leaveWarning.end();
    }
  }

  private async send(question: QuestionDto, listener: AskListenerInterface, signal: AbortSignal): Promise<void> {
    const result = await this._requests.create(question);
    if ("error" in result) {
      listener.onEvent({ type: "error", message: result.error });
      return;
    }

    await this._client.ask(result.request, listener, signal);
  }
}
