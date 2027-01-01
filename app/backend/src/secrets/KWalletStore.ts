import type CommandSecretReader from "./CommandSecretReader";
import type SecretStoreInterface from "./SecretStoreInterface";

/**
 * Reads secrets from KDE Wallet with `kwallet-query`: the password entry named after the variable,
 * in the folder `ForgejoAsk` of the given wallet. Entries made in the KWallet app are found too.
 */
export default class KWalletStore implements SecretStoreInterface {
  public static readonly FOLDER = "ForgejoAsk";

  public constructor(
    private readonly _reader: CommandSecretReader,
    private readonly _wallet: string,
  ) {}

  public async lookup(name: string): Promise<string | undefined> {
    return this._reader.read(name, "kwallet-query", ["-f", KWalletStore.FOLDER, "-r", name, this._wallet]);
  }
}
