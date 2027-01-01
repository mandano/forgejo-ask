import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type SessionCheckInterface from "./SessionCheckInterface";
import type SessionRegistry from "./SessionRegistry";

/**
 * A follow-up must ask in the mode its session started in: a thread keeps its mode. A `diff`
 * question ignores `sessionId`, and an id without a record starts a new session, so both pass.
 */
export default class SessionModeCheck implements SessionCheckInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _defaultMode: AskMode,
  ) {}

  public async mismatch(request: AskRequestDto): Promise<string | undefined> {
    const mode = request.mode ?? this._defaultMode;
    if (request.sessionId === undefined || mode === "diff") {
      return undefined;
    }

    const record = await this._registry.find(request.sessionId);
    if (record === undefined || record.mode === mode) {
      return undefined;
    }

    return `mode ${mode} doesn't match the session's mode ${record.mode}; a thread keeps its mode`;
  }
}
