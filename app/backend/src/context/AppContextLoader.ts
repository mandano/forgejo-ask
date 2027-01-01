import BackendConfigLoader from "../config/BackendConfigLoader";
import ModelBaseUrlPolicy from "../models/ModelBaseUrlPolicy";
import ModelCatalogLoader from "../models/ModelCatalogLoader";
import ModelEntryParser from "../models/ModelEntryParser";
import ModelModeCoverage from "../models/ModelModeCoverage";
import ModelModes from "../models/ModelModes";
import ModelProviders from "../models/ModelProviders";
import type CommandRunnerInterface from "../secrets/CommandRunnerInterface";
import KeyringSecrets from "../secrets/KeyringSecrets";
import SecretStoreFactory from "../secrets/SecretStoreFactory";
import AppContext from "./AppContext";
import type AppRuntime from "./AppRuntime";

/** Reads the settings from the environment and the keyring, checks them, and returns the backend's context. */
export default class AppContextLoader {
  public constructor(
    private readonly _runtime: AppRuntime,
    private readonly _commands: CommandRunnerInterface,
  ) {}

  public async load(): Promise<AppContext> {
    const env = this._runtime.env;
    const providers = new ModelProviders();
    const baseUrls = new ModelBaseUrlPolicy();
    const parser = new ModelEntryParser(providers, baseUrls);
    const models = new ModelCatalogLoader(parser);
    await this.readKeyring(models);
    const configLoader = new BackendConfigLoader(env, this._runtime.home, models);
    const config = configLoader.load();
    // Every enabled mode has a model that can answer in it, and the default model serves the default mode.
    const modelModes = new ModelModes();
    const coverage = new ModelModeCoverage(modelModes);
    coverage.check(config.models, config.modes, config.defaultMode);
    return new AppContext(config, this._runtime);
  }

  /**
   * Secrets left empty in the environment come from the keyring. They go into the environment,
   * because Claude Code reads the API key from there, and the answerer factories read each model's
   * key from there. The model list comes first, since the lookup needs its key variables; it holds
   * no secret, and the config loads it again once the secrets are in place.
   */
  private async readKeyring(models: ModelCatalogLoader): Promise<void> {
    const env = this._runtime.env;
    const logger = this._runtime.logger;
    const catalog = models.load(env);
    const modelKeyEnvs = catalog.keyEnvs();
    const storeFactory = new SecretStoreFactory(this._commands, logger);
    const keyring = storeFactory.create(env);
    const keyringSecrets = new KeyringSecrets(keyring, logger, modelKeyEnvs);
    const secrets = await keyringSecrets.find(env);
    Object.assign(env, secrets);
  }
}
