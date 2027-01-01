import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type SessionCheckInterface from "./SessionCheckInterface";
import type SessionRegistry from "./SessionRegistry";

/**
 * A follow-up must use the model its session started with: a Claude Code session can't be resumed
 * by another model. Records from before models could be chosen name none; the default model may have
 * changed since, so their model is unknown and any model passes. A `diff` question ignores
 * `sessionId`, and an id without a record starts a new session, so both pass.
 */
export default class SessionModelCheck implements SessionCheckInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _defaultMode: AskMode,
    private readonly _defaultModel: string,
  ) {}

  public async mismatch(request: AskRequestDto): Promise<string | undefined> {
    const mode = request.mode ?? this._defaultMode;
    if (request.sessionId === undefined || mode === "diff") {
      return undefined;
    }

    const record = await this._registry.find(request.sessionId);
    if (record === undefined || record.model === undefined) {
      return undefined;
    }

    const model = request.model ?? this._defaultModel;
    if (model === record.model) {
      return undefined;
    }

    return `model ${model} doesn't match the session's model ${record.model}; a thread keeps its model`;
  }
}
