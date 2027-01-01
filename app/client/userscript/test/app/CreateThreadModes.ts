import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import BackendCapabilities from "../../src/app/BackendCapabilities";
import LocalRepoChooser from "../../src/app/LocalRepoChooser";
import ModelResolver from "../../src/app/ModelResolver";
import ModeResolver from "../../src/app/ModeResolver";
import ThreadModels from "../../src/app/ThreadModels";
import ThreadModes from "../../src/app/ThreadModes";
import RepoSettingsGuard from "../../src/settings/RepoSettingsGuard";
import RepoSettingsStore from "../../src/settings/RepoSettingsStore";
import type SettingsStore from "../../src/settings/SettingsStore";
import CapabilitiesClient from "../backend/CapabilitiesClient";
import CreateSettingsStore from "../settings/CreateSettingsStore";
import ValueStore from "../settings/ValueStore";

type ThreadModesSetup = {
  modes: ThreadModes;
  models: ThreadModels;
  client: CapabilitiesClient;
  capabilities: BackendCapabilities;
  repoSettings: RepoSettingsStore;
  settings: SettingsStore;
};

/**
 * `ThreadModes` and `ThreadModels` for spike/demo over in-memory settings. The backend is unknown
 * until the test sets `client.reply` and awaits `capabilities.refresh()`.
 */
export default class CreateThreadModes {
  public run(): ThreadModesSetup {
    const client = new CapabilitiesClient();
    const capabilities = new BackendCapabilities(client, "spike/demo");
    const location = { owner: "spike", repo: "demo", number: 1 };
    const repoSettings = new RepoSettingsStore(new ValueStore(), new RepoSettingsGuard(new AskModeGuard()), location);
    const settings = new CreateSettingsStore().run();
    const chooser = new LocalRepoChooser();
    const modes = new ThreadModes(capabilities, repoSettings, settings, new ModeResolver(), chooser);
    const models = new ThreadModels(capabilities, repoSettings, settings, new ModelResolver());
    return { modes, models, client, capabilities, repoSettings, settings };
  }
}
