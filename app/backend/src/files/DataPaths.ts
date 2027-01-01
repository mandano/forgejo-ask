import { createHash } from "node:crypto";
import { join } from "node:path";

/**
 * Where the agent mode keeps its data below the data folder. Folder names are hashes or session
 * ids, so no repository name or PR number shows up in a path.
 */
export default class DataPaths {
  private static readonly HASH_LENGTH = 32;

  public constructor(private readonly _dataDir: string) {}

  /** The bare clone that caches one repository (`repo` is the repository's key). */
  public repoDir(repo: string): string {
    const name = this.hash(repo);
    const folder = this.reposDir();
    return join(folder, `${name}.git`);
  }

  /** The bare clones and their records. */
  public reposDir(): string {
    return join(this._dataDir, "repos");
  }

  /** The record of one bare clone: whether it is kept, and when it was last used. */
  public repoRecordFile(repo: string): string {
    const name = this.hash(repo);
    const folder = this.reposDir();
    return join(folder, `${name}.json`);
  }

  /** The checkout of one commit of one repository. */
  public worktreeDir(repo: string, sha: string): string {
    const name = this.hash(`${repo}@${sha}`);
    return join(this._dataDir, "worktrees", name);
  }

  public sessionsDir(): string {
    return join(this._dataDir, "sessions");
  }

  /** `sessionId` is a validated UUID. */
  public sessionFile(sessionId: string): string {
    const folder = this.sessionsDir();
    return join(folder, `${sessionId}.json`);
  }

  /**
   * Claude Code's config folder for one session (`CLAUDE_CONFIG_DIR`): its transcript and
   * everything else Claude Code writes while it runs. `sessionId` is a validated UUID.
   */
  public agentConfigDir(sessionId: string): string {
    return join(this._dataDir, "claude", sessionId);
  }

  private hash(text: string): string {
    const digest = createHash("sha256").update(text).digest("hex");
    return digest.slice(0, DataPaths.HASH_LENGTH);
  }
}
