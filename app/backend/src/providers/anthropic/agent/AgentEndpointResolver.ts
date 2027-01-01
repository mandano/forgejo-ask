import type ModelEntryDto from "../../../models/ModelEntryDto";
import type AgentEndpoint from "./AgentEndpoint";

/**
 * Decides where Claude Code sends an `anthropic` entry's requests: the entry's own base URL and the
 * key from its key variable, as the `diff` mode does. The key must be set: Claude Code never falls
 * back to a Claude login, so an entry without its key stops the backend at startup.
 */
export default class AgentEndpointResolver {
  public constructor(private readonly _env: Record<string, string | undefined>) {}

  public resolve(entry: ModelEntryDto): AgentEndpoint {
    const keyEnv = entry.keyEnv;
    if (keyEnv === undefined) {
      throw new Error(`Model "${entry.id}": the anthropic provider needs a key variable (keyEnv)`);
    }

    const apiKey = this._env[keyEnv];
    if (apiKey === undefined || apiKey === "") {
      throw new Error(`Model "${entry.id}": ${keyEnv} must be set, in .env or the keyring`);
    }

    return { apiKey, baseUrl: entry.baseUrl };
  }
}
