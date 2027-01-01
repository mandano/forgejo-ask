import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type RetiredSessionRecordDto from "./RetiredSessionRecordDto";
import type SessionRecordDto from "./SessionRecordDto";
import type SessionTargetDto from "./SessionTargetDto";
import type SessionTargetGuard from "./SessionTargetGuard";

type RecordBase = { sessionId: string; repo: string; target: SessionTargetDto; model?: string; lastUsedAt?: string };

/** Narrows a parsed session file to a `SessionRecordDto`; anything else counts as no record. */
export default class SessionRecordGuard {
  private static readonly RETIRED_MODE = "working-copy";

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
    if (rawMode === SessionRecordGuard.RETIRED_MODE) {
      return this.retired(base);
    }

    const mode = this.mode(rawMode);
    return mode === "checkout" ? this.checkout(value, base) : undefined;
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

  /** The folder such a record names is not read: nothing uses it any more. */
  private retired(base: RecordBase): RetiredSessionRecordDto {
    const record: RetiredSessionRecordDto = { sessionId: base.sessionId, mode: SessionRecordGuard.RETIRED_MODE, repo: base.repo, target: base.target };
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
