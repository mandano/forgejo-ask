import type LoggerInterface from "../logging/LoggerInterface";
import type SecretStoreInterface from "./SecretStoreInterface";

/**
 * Finds the secrets that the environment (`.env`) leaves empty in the keyring: the backend's own and
 * the key variables of its models (`modelKeyEnvs`). A value set in the environment always wins. The
 * log names the variables it found, never their values.
 */
export default class KeyringSecrets {
  public static readonly NAMES: readonly string[] = ["ANTHROPIC_API_KEY", "FORGEJO_ASK_SECRET", "FORGEJO_ASK_FORGEJO_TOKEN"];

  public constructor(
    private readonly _store: SecretStoreInterface,
    private readonly _logger: LoggerInterface,
    private readonly _modelKeyEnvs: readonly string[],
  ) {}

  public async find(env: Record<string, string | undefined>): Promise<Record<string, string>> {
    const found: Record<string, string> = {};
    const missing: string[] = [];
    const lookups = this.names();
    for (const name of lookups) {
      if (env[name]) {
        continue;
      }

      const value = await this._store.lookup(name);
      if (value === undefined) {
        missing.push(name);
      } else {
        found[name] = value;
      }
    }

    const names = Object.keys(found);
    if (names.length > 0) {
      this._logger.info(`read ${names.join(", ")} from the keyring`, KeyringSecrets.name);
    }
    if (missing.length > 0) {
      this._logger.info(`${missing.join(", ")} neither in the environment nor in the keyring`, KeyringSecrets.name);
    }

    return found;
  }

  private names(): string[] {
    const names = [...KeyringSecrets.NAMES];
    for (const name of this._modelKeyEnvs) {
      if (!names.includes(name)) {
        names.push(name);
      }
    }

    return names;
  }
}
