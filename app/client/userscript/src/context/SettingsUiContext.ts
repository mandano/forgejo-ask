import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import OpenThreadsForm from "../app/OpenThreadsForm";
import ModelSettingChoices from "../settings/ModelSettingChoices";
import RepoCacheClearNote from "../settings/RepoCacheClearNote";
import RepoSettingsForm from "../settings/RepoSettingsForm";
import SettingsForm from "../settings/SettingsForm";
import SitesForm from "../settings/SitesForm";
import OpenThreadsList from "../threads/OpenThreadsList";
import ThreadPageUrl from "../threads/ThreadPageUrl";
import ThreadScopeParser from "../threads/ThreadScopeParser";
import ThreadTargetReader from "../threads/ThreadTargetReader";
import SitePurge from "../trust/SitePurge";
import AskTargetLabel from "../ui/AskTargetLabel";
import ClosedShadowHost from "../ui/ClosedShadowHost";
import FieldHelpBuilder from "../ui/FieldHelpBuilder";
import ModelLabels from "../ui/ModelLabels";
import ModeLabels from "../ui/ModeLabels";
import OpenThreadsModal from "../ui/OpenThreadsModal";
import OutageLabels from "../ui/OutageLabels";
import OpenThreadsModalBuilder from "../ui/OpenThreadsModalBuilder";
import OpenThreadsViewFactory from "../ui/OpenThreadsViewFactory";
import PageProfiles from "../ui/PageProfiles";
import type ScopeTargetLabels from "../ui/ScopeTargetLabels";
import SettingsModal from "../ui/SettingsModal";
import SettingsModalBuilder from "../ui/SettingsModalBuilder";
import SitesSection from "../ui/SitesSection";
import ThreadScopeTitle from "../ui/ThreadScopeTitle";
import ThreadTimeLabel from "../ui/ThreadTimeLabel";
import type AppRuntime from "./AppRuntime";
import type BackendContext from "./BackendContext";
import type RepoContext from "./RepoContext";
import type StorageContext from "./StorageContext";

/**
 * The popups opened from the userscript manager's menu: the settings, also opened from the panel,
 * which show the repository's section when there is a repository, and the open threads of every
 * page, also opened from the badge.
 */
export default class SettingsUiContext {
  private _outageLabels: OutageLabels | undefined;
  private _modelLabels: ModelLabels | undefined;
  private _modal: SettingsModal | undefined;
  private _openThreads: OpenThreadsModal | undefined;

  public constructor(
    private readonly _runtime: AppRuntime,
    private readonly _storage: StorageContext,
    private readonly _backend: BackendContext,
    private readonly _repo: RepoContext | undefined,
  ) {}

  public get outageLabels(): OutageLabels {
    if (this._outageLabels === undefined) {
      this._outageLabels = new OutageLabels();
    }

    return this._outageLabels;
  }

  public get modelLabels(): ModelLabels {
    if (this._modelLabels === undefined) {
      this._modelLabels = new ModelLabels(this.outageLabels);
    }

    return this._modelLabels;
  }

  public get modal(): SettingsModal {
    if (this._modal === undefined) {
      const document = this._runtime.document;
      const host = new ClosedShadowHost(document);
      const sitesForm = new SitesForm(this._storage.siteTrust, this._runtime.reload);
      const sites = new SitesSection(document, sitesForm);
      const help = new FieldHelpBuilder(document);
      const builder = new SettingsModalBuilder(document, help, sites);
      const form = this.form();
      this._modal = new SettingsModal(document, host, builder, form, this._storage.modeGuard);
    }

    return this._modal;
  }

  /** Lists, resolves and clears the threads of every page; resolving queues the backend sessions like the panel does. */
  public get openThreads(): OpenThreadsModal {
    if (this._openThreads === undefined) {
      const document = this._runtime.document;
      const host = new ClosedShadowHost(document, OpenThreadsModal.HOST_CLASS);
      const builder = new OpenThreadsModalBuilder(document);
      const form = this.openThreadsForm();
      this._openThreads = new OpenThreadsModal(document, host, builder, form);
    }

    return this._openThreads;
  }

  /** Used once, at the start, so it isn't kept. */
  public get sitePurge(): SitePurge {
    const list = this.openThreadsList();
    return new SitePurge(this._storage.siteTrust, list);
  }

  private openThreadsList(): OpenThreadsList {
    const refKinds = new RefKindGuard();
    const scopes = new ThreadScopeParser(refKinds);
    return new OpenThreadsList(this._storage.threads, scopes, this._backend.resolves);
  }

  private openThreadsForm(): OpenThreadsForm {
    const list = this.openThreadsList();
    const labels: ScopeTargetLabels = {
      pr: new AskTargetLabel(PageProfiles.PR),
      commit: new AskTargetLabel(PageProfiles.COMMIT),
      file: new AskTargetLabel(PageProfiles.FILE),
    };
    const targets = new ThreadTargetReader();
    const titles = new ThreadScopeTitle();
    const urls = new ThreadPageUrl();
    const times = new ThreadTimeLabel();
    const views = new OpenThreadsViewFactory(labels, targets, titles, urls, times);
    return new OpenThreadsForm(list, views);
  }

  private form(): SettingsForm {
    const modeLabels = new ModeLabels(this.outageLabels);
    const modelLabels = this.modelLabels;
    const choices = new ModelSettingChoices(modelLabels, modeLabels);
    const repoForm = this.repoForm();
    return new SettingsForm(this._storage.settings, modeLabels, modelLabels, choices, repoForm);
  }

  private repoForm(): RepoSettingsForm | undefined {
    const repo = this._repo;
    if (repo === undefined) {
      return undefined;
    }

    const outages = this.outageLabels;
    const clearNote = new RepoCacheClearNote(outages);
    return new RepoSettingsForm(repo.settings, repo.capabilities, repo.localRepos, repo.modeResolver, this._backend.repoCacheClient, clearNote, outages);
  }
}
