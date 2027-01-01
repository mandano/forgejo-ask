import type LoggerInterface from "../logging/LoggerInterface";
import CascadeSecretStore from "./CascadeSecretStore";
import CommandSecretReader from "./CommandSecretReader";
import type CommandRunnerInterface from "./CommandRunnerInterface";
import EmptySecretStore from "./EmptySecretStore";
import KWalletStore from "./KWalletStore";
import type SecretStoreInterface from "./SecretStoreInterface";
import SecretToolStore from "./SecretToolStore";

/**
 * Picks the keyring from `FORGEJO_ASK_KEYRING`. `on` (default) asks KDE Wallet first (the wallet
 * named by `FORGEJO_ASK_KWALLET`, default `kdewallet`), then the Secret Service. `off` asks neither.
 */
export default class SecretStoreFactory {
  private static readonly DEFAULT_WALLET = "kdewallet";

  public constructor(
    private readonly _runner: CommandRunnerInterface,
    private readonly _logger: LoggerInterface,
  ) {}

  public create(env: Record<string, string | undefined>): SecretStoreInterface {
    const raw = env.FORGEJO_ASK_KEYRING || "on";
    if (raw === "off") {
      return new EmptySecretStore();
    }

    if (raw !== "on") {
      throw new Error(`FORGEJO_ASK_KEYRING must be on or off, got "${raw}"`);
    }

    const reader = new CommandSecretReader(this._runner, this._logger);
    const wallet = env.FORGEJO_ASK_KWALLET || SecretStoreFactory.DEFAULT_WALLET;
    const kwallet = new KWalletStore(reader, wallet);
    const secretTool = new SecretToolStore(reader);
    return new CascadeSecretStore([kwallet, secretTool]);
  }
}
