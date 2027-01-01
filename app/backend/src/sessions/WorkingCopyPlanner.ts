import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AgentSessionDto from "../agent/AgentSessionDto";
import type TranscriptStoreInterface from "../agent/TranscriptStoreInterface";
import type LocalRepoFinderInterface from "../local/LocalRepoFinderInterface";
import type IdGeneratorInterface from "./IdGeneratorInterface";
import type SessionPlannerInterface from "./SessionPlannerInterface";
import type SessionRegistry from "./SessionRegistry";
import type SessionTargets from "./SessionTargets";
import SessionUnavailableError from "./SessionUnavailableError";
import type WorkingCopySessionRecordDto from "./WorkingCopySessionRecordDto";

/**
 * Sets up `working-copy` sessions: the agent reads the reviewer's local clone as it is. Nothing is
 * fetched, checked out or written to the folder. A new session takes the folder from the request's
 * `localRepoId`; a follow-up keeps the folder in its record, as long as a fresh scan still finds it
 * below the configured roots as a clone of the repository.
 */
export default class WorkingCopyPlanner implements SessionPlannerInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _localRepos: LocalRepoFinderInterface,
    private readonly _transcripts: TranscriptStoreInterface,
    private readonly _ids: IdGeneratorInterface,
    private readonly _targets: SessionTargets,
  ) {}

  public async prepare(request: AskRequestDto): Promise<AgentSessionDto> {
    const record = request.sessionId === undefined ? undefined : await this._registry.find(request.sessionId);
    if (record === undefined) {
      return this.start(request);
    }

    // Replacing a checkout record would leave its worktree behind; `SessionModeCheck` answers 400 before this.
    if (record.mode !== "working-copy") {
      throw new SessionUnavailableError("This thread's session runs in another mode. Resolve the thread and start a new one.");
    }

    const target = this._targets.of(request.target);
    if (record.repo !== request.repo || !this._targets.same(record.target, target)) {
      return this.start(request);
    }

    return this.continueSession(record);
  }

  private async continueSession(record: WorkingCopySessionRecordDto): Promise<AgentSessionDto> {
    const stillThere = await this._localRepos.contains(record.repo, record.folder);
    if (!stillThere) {
      throw new SessionUnavailableError("This thread's working copy is no longer found below the backend's local roots. Resolve the thread and start a new one.");
    }

    // Records the follow-up's time, so the session doesn't expire.
    await this._registry.touch(record);
    const resume = await this._transcripts.exists(record.sessionId);
    return { sessionId: record.sessionId, mode: "working-copy", cwd: record.folder, resume, isNew: false };
  }

  /** A thread's first question, or a known session id the backend has no record of any more. */
  private async start(request: AskRequestDto): Promise<AgentSessionDto> {
    const folder = await this.folder(request);
    const sessionId = request.sessionId ?? this._ids.next();
    const target = this._targets.of(request.target);
    await this._registry.save({ sessionId, mode: "working-copy", repo: request.repo, target, folder, model: request.model });
    return { sessionId, mode: "working-copy", cwd: folder, resume: false, isNew: request.sessionId === undefined };
  }

  private async folder(request: AskRequestDto): Promise<string> {
    if (request.localRepoId === undefined) {
      throw new SessionUnavailableError("Choose a local working copy for this repository in the settings first.");
    }

    const folder = await this._localRepos.pathOf(request.repo, request.localRepoId);
    if (folder === undefined) {
      throw new SessionUnavailableError("The chosen local working copy was not found below the backend's local roots. Choose it again in the settings.");
    }

    return folder;
  }
}
