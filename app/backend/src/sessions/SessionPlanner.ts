import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AgentSessionDto from "../agent/AgentSessionDto";
import type TranscriptStoreInterface from "../agent/TranscriptStoreInterface";
import type KeyedLock from "../files/KeyedLock";
import type WorktreeManager from "../git/WorktreeManager";
import type CheckoutFetcher from "./CheckoutFetcher";
import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type IdGeneratorInterface from "./IdGeneratorInterface";
import type SessionPlannerInterface from "./SessionPlannerInterface";
import type SessionRegistry from "./SessionRegistry";
import type SessionTargets from "./SessionTargets";

/**
 * Finds or sets up the agent session for a question. A thread's first question records whether the
 * repository's clone is kept, fetches the commit it is about (a PR's head, or the page's sha;
 * borrowing objects from a local clone when the request names one) and checks it out;
 * follow-ups keep the commit their session started on, so the agent
 * keeps reading the code the conversation is about. The session record is saved before the agent
 * runs, so a crash still leaves something `DELETE /v1/sessions/{sessionId}` can clean up.
 */
export default class SessionPlanner implements SessionPlannerInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _fetcher: CheckoutFetcher,
    private readonly _worktrees: WorktreeManager,
    private readonly _transcripts: TranscriptStoreInterface,
    private readonly _ids: IdGeneratorInterface,
    private readonly _lock: KeyedLock,
    private readonly _targets: SessionTargets,
  ) {}

  public async prepare(request: AskRequestDto): Promise<AgentSessionDto> {
    const record = request.sessionId === undefined ? undefined : await this._registry.find(request.sessionId);
    if (record !== undefined && record.mode === "checkout" && this.isSameTarget(record, request)) {
      return this.continueSession(record);
    }

    const sessionId = request.sessionId ?? this._ids.next();
    const isNew = request.sessionId === undefined;
    const saved = await this._lock.run(request.repo, () => this.checkOut(request, sessionId));
    return { sessionId, mode: "checkout", cwd: saved.worktree, sha: saved.sha, resume: false, isNew };
  }

  private async continueSession(record: CheckoutSessionRecordDto): Promise<AgentSessionDto> {
    const cwd = await this._lock.run(record.repo, () => this.reopen(record));
    const resume = await this._transcripts.exists(record.sessionId);
    return { sessionId: record.sessionId, mode: "checkout", cwd, sha: record.sha, resume, isNew: false };
  }

  private isSameTarget(record: CheckoutSessionRecordDto, request: AskRequestDto): boolean {
    const target = this._targets.of(request.target);
    return record.repo === request.repo && this._targets.same(record.target, target);
  }

  private async checkOut(request: AskRequestDto, sessionId: string): Promise<CheckoutSessionRecordDto> {
    const sha = await this._fetcher.fetchFor(request);
    const worktree = await this._worktrees.ensure(request.repo, sha);
    const target = this._targets.of(request.target);
    const record: CheckoutSessionRecordDto = { sessionId, mode: "checkout", repo: request.repo, target, sha, worktree, model: request.model };
    await this._registry.save(record);
    return record;
  }

  /** Restores the worktree if needed and records the follow-up's time, so the session doesn't expire. */
  private async reopen(record: CheckoutSessionRecordDto): Promise<string> {
    const worktree = await this.restore(record);
    await this._registry.touch({ ...record, worktree });
    return worktree;
  }

  /** Checks the session's commit out again if its worktree was removed meanwhile. */
  private async restore(record: CheckoutSessionRecordDto): Promise<string> {
    if (await this._worktrees.exists(record.worktree)) {
      return record.worktree;
    }

    await this._fetcher.fetchAgain(record);
    return this._worktrees.ensure(record.repo, record.sha);
  }
}
