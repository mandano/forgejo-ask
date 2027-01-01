import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type GitRemoteReader from "./GitRemoteReader";
import type LocalCloneDto from "./LocalCloneDto";
import type LocalRepoScanner from "./LocalRepoScanner";

/**
 * The local clones below the configured roots, with their remotes. A scan is kept in memory for
 * a minute and never written anywhere.
 */
export default class LocalCloneCatalog {
  public static readonly MAX_AGE_MS = 60_000;
  private _scannedAt = 0;
  private _clones: LocalCloneDto[] | undefined;

  public constructor(
    private readonly _scanner: LocalRepoScanner,
    private readonly _remotes: GitRemoteReader,
    private readonly _clock: ClockInterface,
  ) {}

  /** The last scan if it is less than a minute old, otherwise a new one. */
  public async current(): Promise<LocalCloneDto[]> {
    const age = this._clock.now().getTime() - this._scannedAt;
    if (this._clones !== undefined && age < LocalCloneCatalog.MAX_AGE_MS) {
      return this._clones;
    }

    return this.fresh();
  }

  /** Scans again, for when a clone is about to be used. */
  public async fresh(): Promise<LocalCloneDto[]> {
    const folders = await this._scanner.scan();
    const clones: LocalCloneDto[] = [];
    for (const folder of folders) {
      const remoteUrls = await this._remotes.urls(folder.path);
      clones.push({ ...folder, remoteUrls });
    }

    this._clones = clones;
    this._scannedAt = this._clock.now().getTime();
    return clones;
  }
}
