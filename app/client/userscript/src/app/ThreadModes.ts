import type AskMode from "@forgejo-ask/shared/AskMode";
import type BackendOutage from "../backend/BackendOutage";
import type RepoSettingsStoreInterface from "../settings/RepoSettingsStoreInterface";
import type SettingsStoreInterface from "../settings/SettingsStoreInterface";
import type BackendCapabilities from "./BackendCapabilities";
import type LocalRepoChooser from "./LocalRepoChooser";
import type ModeResolver from "./ModeResolver";

/** Answers which modes a thread may pick, which one it uses, and which local clone it uses. */
export default class ThreadModes {
  public constructor(
    private readonly _capabilities: BackendCapabilities,
    private readonly _repoSettings: RepoSettingsStoreInterface,
    private readonly _settings: SettingsStoreInterface,
    private readonly _resolver: ModeResolver,
    private readonly _chooser: LocalRepoChooser,
  ) {}

  /** The modes the backend allows; empty while it is unknown. */
  public offered(): AskMode[] {
    const capabilities = this._capabilities.current;
    return capabilities === undefined ? [] : [...capabilities.modes];
  }

  /** Why the backend's modes are unknown; undefined before its first reply and while they are known. */
  public get outage(): BackendOutage | undefined {
    return this._capabilities.outage;
  }

  public modeFor(threadMode: AskMode | undefined): AskMode | undefined {
    const repo = this._repoSettings.load();
    const global = this._settings.load();
    return this._resolver.resolve(threadMode, repo.mode, global.defaultMode, this._capabilities.current);
  }

  /** The thread's or a setting's mode; undefined when the backend's default applies. */
  public chosenFor(threadMode: AskMode | undefined): AskMode | undefined {
    const repo = this._repoSettings.load();
    const global = this._settings.load();
    return this._resolver.chosen(threadMode, repo.mode, global.defaultMode, this._capabilities.current);
  }

  /** The local clone a `checkout` session borrows from, or the folder a `working-copy` session reads; undefined for `diff`. */
  public localRepoFor(mode: AskMode | undefined): string | undefined {
    if (mode !== "checkout" && mode !== "working-copy") {
      return undefined;
    }

    const repo = this._repoSettings.load();
    const offered = this._capabilities.current?.localRepos;
    return this._chooser.choose(repo.localRepoId, offered);
  }

  /**
   * Whether a new session keeps the repository's clone. Only `checkout` has one; without a mode the
   * backend's default applies, which may be `checkout`, and the backend ignores it for the others.
   */
  public keepsRepoCache(mode: AskMode | undefined): boolean {
    if (mode !== undefined && mode !== "checkout") {
      return false;
    }

    const repo = this._repoSettings.load();
    return repo.keepRepoCache === true;
  }
}
