import Anthropic from "@anthropic-ai/sdk";
import type AnswererInterface from "../../../ask/AnswererInterface";
import type AnswererFactoryInterface from "../../../models/AnswererFactoryInterface";
import type ModelEntryDto from "../../../models/ModelEntryDto";
import ClaudeApiAnswerer from "./ClaudeApiAnswerer";
import ClaudeErrorMapper from "./ClaudeErrorMapper";

/**
 * Builds a Messages API answerer for an `anthropic` entry, with the key from the entry's variable.
 * The key must be set: passing it in code also keeps the SDK from reading another credential from
 * the environment or an `ant auth login` profile. An entry without a base URL uses
 * `ANTHROPIC_BASE_URL` or the SDK's default.
 */
export default class ClaudeAnswererFactory implements AnswererFactoryInterface {
  public constructor(private readonly _env: Record<string, string | undefined>) {}

  public create(entry: ModelEntryDto): AnswererInterface {
    const keyEnv = entry.keyEnv;
    if (keyEnv === undefined) {
      throw new Error(`Model "${entry.id}": the anthropic provider needs a key variable (keyEnv)`);
    }

    const key = this._env[keyEnv];
    if (key === undefined || key === "") {
      throw new Error(`Model "${entry.id}": ${keyEnv} must be set, in .env or the keyring`);
    }

    const client = new Anthropic({ apiKey: key, baseURL: entry.baseUrl });
    const errorMapper = new ClaudeErrorMapper(keyEnv);
    return new ClaudeApiAnswerer(client, entry, errorMapper);
  }
}
