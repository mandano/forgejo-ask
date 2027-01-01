import RepoSettingsForm from "../../src/settings/RepoSettingsForm";
import ModelSettingChoices from "../../src/settings/ModelSettingChoices";
import RepoCacheClearNote from "../../src/settings/RepoCacheClearNote";
import SettingsForm from "../../src/settings/SettingsForm";
import type SettingsStoreInterface from "../../src/settings/SettingsStoreInterface";
import ModelLabels from "../../src/ui/ModelLabels";
import ModeLabels from "../../src/ui/ModeLabels";
import OutageLabels from "../../src/ui/OutageLabels";
import CreateThreadModes from "../app/CreateThreadModes";
import LocalRepoChooser from "../../src/app/LocalRepoChooser";
import ModeResolver from "../../src/app/ModeResolver";
import RepoCacheClient from "../backend/RepoCacheClient";

type SettingsFormSetup = ReturnType<CreateThreadModes["run"]> & {
  form: SettingsForm;
  repoForm: RepoSettingsForm;
  cache: RepoCacheClient;
};

/**
 * A settings form for spike/demo over in-memory settings (secret `s3cret`). The backend is
 * unknown until the test sets `client.reply`; `form.open()` asks it. Cache clearing goes to `cache`.
 * `outside` builds the form of a page outside a pull request, with no repository part.
 */
export default class CreateSettingsForm {
  public run(): SettingsFormSetup {
    const setup = new CreateThreadModes().run();
    const cache = new RepoCacheClient();
    const outages = new OutageLabels();
    const repoForm = new RepoSettingsForm(
      setup.repoSettings,
      setup.capabilities,
      new LocalRepoChooser(),
      new ModeResolver(),
      cache,
      new RepoCacheClearNote(outages),
      outages,
    );
    const form = this.form(setup.settings, repoForm);
    return { ...setup, form, repoForm, cache };
  }

  public outside(settings: SettingsStoreInterface): SettingsForm {
    return this.form(settings, undefined);
  }

  private form(settings: SettingsStoreInterface, repoForm: RepoSettingsForm | undefined): SettingsForm {
    const outages = new OutageLabels();
    const modeLabels = new ModeLabels(outages);
    const modelLabels = new ModelLabels(outages);
    const choices = new ModelSettingChoices(modelLabels, modeLabels);
    return new SettingsForm(settings, modeLabels, modelLabels, choices, repoForm);
  }
}
