import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import type ErrorEventFactory from "../ask/ErrorEventFactory";
import type EventSinkInterface from "../ask/EventSinkInterface";
import type LoggerInterface from "../logging/LoggerInterface";
import type SessionCleanerInterface from "../sessions/SessionCleanerInterface";
import type SessionPlannerInterface from "../sessions/SessionPlannerInterface";
import SessionUnavailableError from "../sessions/SessionUnavailableError";
import type AgentAnswererInterface from "./AgentAnswererInterface";
import type AgentPromptInterface from "./AgentPromptInterface";
import type AgentRunDto from "./AgentRunDto";
import type AgentSessionDto from "./AgentSessionDto";

/**
 * The agent modes (`checkout`, `working-copy`): answers in the session its planner sets up. Sends
 * the `session` event first, with the session's mode and the request's model (a follow-up's model is
 * its session's, which `SessionModelCheck` ensures), then the deltas and tool calls, then `done` or `error`. A new session whose first
 * answer doesn't complete is deleted right away, because the browser keeps no thread for it and
 * so would never resolve it.
 */
export default class AgentAskStreamer implements AskStreamerInterface {
  public constructor(
    private readonly _planner: SessionPlannerInterface,
    private readonly _prompts: AgentPromptInterface,
    private readonly _answerer: AgentAnswererInterface,
    private readonly _cleaner: SessionCleanerInterface,
    private readonly _errors: ErrorEventFactory,
    private readonly _logger: LoggerInterface,
    /** Shown when the session can't be set up for a reason the reviewer can't fix. */
    private readonly _failureMessage: string,
  ) {}

  public async stream(request: AskRequestDto, sink: EventSinkInterface, signal: AbortSignal): Promise<void> {
    const session = await this.tryPrepare(request);
    if (typeof session === "string") {
      this.finish({ type: "error", message: session }, sink, signal);
      return;
    }

    sink.send({ type: "session", sessionId: session.sessionId, mode: session.mode, model: request.model });
    const last = await this.tryAnswer(request, session, sink, signal);

    const completed = last.type === "done" && !signal.aborted;
    if (session.isNew && !completed) {
      await this.tryClean(session.sessionId);
    }

    this.finish(last, sink, signal);
  }

  private finish(event: StreamEventDto, sink: EventSinkInterface, signal: AbortSignal): void {
    if (!signal.aborted) {
      sink.send(event);
    }
  }

  /** The session, or the message to show when it can't be set up. */
  private async tryPrepare(request: AskRequestDto): Promise<AgentSessionDto | string> {
    try {
      return await this._planner.prepare(request);
    } catch (error) {
      return this.failure(error);
    }
  }

  private failure(error: unknown): string {
    if (error instanceof SessionUnavailableError) {
      return error.message;
    }

    // GitFailedError names only the git command, so no path or URL ends up in the log.
    const detail = error instanceof Error ? error.message : typeof error;
    this._logger.error(`session setup failed: ${detail}`, AgentAskStreamer.name);
    return this._failureMessage;
  }

  private async tryAnswer(request: AskRequestDto, session: AgentSessionDto, sink: EventSinkInterface, signal: AbortSignal): Promise<StreamEventDto> {
    try {
      return await this.answer(request, session, sink, signal);
    } catch (error) {
      return this._errors.create(error, signal);
    }
  }

  private async answer(request: AskRequestDto, session: AgentSessionDto, sink: EventSinkInterface, signal: AbortSignal): Promise<StreamEventDto> {
    const prompt = await this._prompts.build(request, session);
    const run: AgentRunDto = { cwd: session.cwd, prompt, sessionId: session.sessionId, resume: session.resume };
    const events = this._answerer.stream(run, signal);
    for await (const event of events) {
      sink.send(event);
    }

    return { type: "done" };
  }

  private async tryClean(sessionId: string): Promise<void> {
    try {
      return await this._cleaner.clean(sessionId);
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`could not delete an unfinished new session: ${name}`, AgentAskStreamer.name);
    }
  }
}
