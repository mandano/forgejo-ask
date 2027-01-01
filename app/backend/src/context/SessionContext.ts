import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import TranscriptStore from "../providers/anthropic/agent/TranscriptStore";
import type BackendConfig from "../config/BackendConfig";
import SessionCleaner from "../sessions/SessionCleaner";
import SessionExpiry from "../sessions/SessionExpiry";
import SessionExpiryJob from "../sessions/SessionExpiryJob";
import SessionRecordGuard from "../sessions/SessionRecordGuard";
import SessionRegistry from "../sessions/SessionRegistry";
import SessionTargetGuard from "../sessions/SessionTargetGuard";
import SessionTargets from "../sessions/SessionTargets";
import type AppRuntime from "./AppRuntime";
import type RepoContext from "./RepoContext";
import type SystemContext from "./SystemContext";

/**
 * The session records of the agent modes, their transcripts, the cleanup that deletes both, and
 * the expiry of sessions nobody resolved (`FORGEJO_ASK_SESSION_DAYS`).
 */
export default class SessionContext {
  private _registry: SessionRegistry | undefined;
  private _transcripts: TranscriptStore | undefined;
  private _targets: SessionTargets | undefined;
  private _cleaner: SessionCleaner | undefined;
  private _expiryJob: SessionExpiryJob | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _system: SystemContext,
    private readonly _repo: RepoContext,
  ) {}

  public get registry(): SessionRegistry {
    if (this._registry === undefined) {
      const refKinds = new RefKindGuard();
      const targetGuard = new SessionTargetGuard(refKinds);
      const modeGuard = new AskModeGuard();
      const recordGuard = new SessionRecordGuard(modeGuard, targetGuard, this._config.forgejo);
      this._registry = new SessionRegistry(this._system.files, this._system.paths, recordGuard, this._runtime.clock);
    }

    return this._registry;
  }

  public get transcripts(): TranscriptStore {
    if (this._transcripts === undefined) {
      this._transcripts = new TranscriptStore(this._system.files, this._system.paths);
    }

    return this._transcripts;
  }

  public get targets(): SessionTargets {
    if (this._targets === undefined) {
      this._targets = new SessionTargets();
    }

    return this._targets;
  }

  /** Wired whatever the modes, so threads from an earlier checkout-mode run can still be resolved. */
  public get cleaner(): SessionCleaner {
    if (this._cleaner === undefined) {
      this._cleaner = new SessionCleaner(this.registry, this.transcripts, this._repo.worktrees, this._repo.repos, this._system.lock);
    }

    return this._cleaner;
  }

  public get expiryJob(): SessionExpiryJob {
    if (this._expiryJob === undefined) {
      const runtime = this._runtime;
      const expiry = new SessionExpiry(this.registry, this.cleaner, runtime.clock, this._config.sessionDays);
      this._expiryJob = new SessionExpiryJob(expiry, runtime.logger);
    }

    return this._expiryJob;
  }
}
