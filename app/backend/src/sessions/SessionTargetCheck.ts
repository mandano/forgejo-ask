import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type SessionCheckInterface from "./SessionCheckInterface";
import type SessionRegistry from "./SessionRegistry";
import type SessionTargets from "./SessionTargets";

/**
 * A follow-up must be about the repository and target its session started with: a thread keeps its
 * PR, commit or file view. Otherwise the agent would answer from a checkout of other code. A `diff`
 * question ignores `sessionId`, and an id without a record starts a new session, so both pass.
 */
export default class SessionTargetCheck implements SessionCheckInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _defaultMode: AskMode,
    private readonly _targets: SessionTargets,
  ) {}

  public async mismatch(request: AskRequestDto): Promise<string | undefined> {
    const mode = request.mode ?? this._defaultMode;
    if (request.sessionId === undefined || mode === "diff") {
      return undefined;
    }

    const record = await this._registry.find(request.sessionId);
    if (record === undefined) {
      return undefined;
    }

    const target = this._targets.of(request.target);
    if (record.repo === request.repo && this._targets.same(record.target, target)) {
      return undefined;
    }

    return "the question's repository or target doesn't match its session's; a thread keeps its target";
  }
}
