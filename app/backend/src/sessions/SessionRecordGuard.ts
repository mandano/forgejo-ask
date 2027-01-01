import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type SessionRecordDto from "./SessionRecordDto";
import type SessionTargetDto from "./SessionTargetDto";
import type SessionTargetGuard from "./SessionTargetGuard";
import type WorkingCopySessionRecordDto from "./WorkingCopySessionRecordDto";

type RecordBase = { sessionId: string; repo: string; target: SessionTargetDto; model?: string; lastUsedAt?: string };

/** Narrows a parsed session file to a `SessionRecordDto`; anything else counts as no record. */
export default class SessionRecordGuard {
  public constructor(
    private readonly _modes: AskModeGuard,
    private readonly _targets: SessionTargetGuard,
    private readonly _instances: ForgejoInstances,
  ) {}

  public check(value: unknown): SessionRecordDto | undefined {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }

    const base = this.base(value);
    if (base === undefined) {
      return undefined;
    }

    const rawMode = "mode" in value ? value.mode : undefined;
    const mode = this.mode(rawMode);
    if (mode === "checkout") {
      return this.checkout(value, base);
    }

    if (mode === "working-copy") {
      return this.workingCopy(value, base);
    }

    return undefined;
  }

  private base(value: object): RecordBase | undefined {
    if (!("sessionId" in value) || !("repo" in value)) {
      return undefined;
    }

    const { sessionId, repo } = value;
    const target = this._targets.check(value);
    if (typeof sessionId !== "string" || typeof repo !== "string" || target === undefined) {
      return undefined;
    }

    // Records from before several instances hold a plain `owner/name`.
    const key = this._instances.qualify(repo);
    const base: RecordBase = { sessionId, repo: key, target };
    // Records from before models could be chosen have none; the default model is used for them.
    const model: unknown = Reflect.get(value, "model");
    if (typeof model === "string" && model !== "") {
      base.model = model;
    }

    // Records from before sessions expired have none; `SessionExpiry` stamps them.
    const lastUsedAt: unknown = Reflect.get(value, "lastUsedAt");
    if (typeof lastUsedAt === "string" && lastUsedAt !== "") {
      base.lastUsedAt = lastUsedAt;
    }

    return base;
  }

  private withOptional<T extends { model?: string; lastUsedAt?: string }>(record: T, base: RecordBase): T {
    if (base.model !== undefined) {
      record.model = base.model;
    }

    if (base.lastUsedAt !== undefined) {
      record.lastUsedAt = base.lastUsedAt;
    }

    return record;
  }

  private checkout(value: object, base: RecordBase): CheckoutSessionRecordDto | undefined {
    if (!("sha" in value) || !("worktree" in value)) {
      return undefined;
    }

    const { sha, worktree } = value;
    if (typeof sha !== "string" || typeof worktree !== "string") {
      return undefined;
    }

    const record: CheckoutSessionRecordDto = { sessionId: base.sessionId, mode: "checkout", repo: base.repo, target: base.target, sha, worktree };
    return this.withOptional(record, base);
  }

  private workingCopy(value: object, base: RecordBase): WorkingCopySessionRecordDto | undefined {
    if (!("folder" in value) || typeof value.folder !== "string" || value.folder === "") {
      return undefined;
    }

    const record: WorkingCopySessionRecordDto = { sessionId: base.sessionId, mode: "working-copy", repo: base.repo, target: base.target, folder: value.folder };
    return this.withOptional(record, base);
  }

  /** Records from before modes existed have none; only the checkout mode wrote records then. */
  private mode(value: unknown): AskMode | undefined {
    if (value === undefined) {
      return "checkout";
    }

    return this._modes.check(value);
  }
}
