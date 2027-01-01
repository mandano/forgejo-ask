import OpenAI from "openai";
import type AnswererInterface from "../../ask/AnswererInterface";
import type LoggerInterface from "../../logging/LoggerInterface";
import type AnswererFactoryInterface from "../../models/AnswererFactoryInterface";
import type ModelEntryDto from "../../models/ModelEntryDto";
import ModelProviders from "../../models/ModelProviders";
import ChatClient from "./ChatClient";
import type ChatChunkReader from "./ChatChunkReader";
import type ChatErrorFetch from "./ChatErrorFetch";
import OpenAiCompatibleAnswerer from "./OpenAiCompatibleAnswerer";
import type OpenAiErrorDetail from "./OpenAiErrorDetail";
import OpenAiErrorMapper from "./OpenAiErrorMapper";
import type OpenAiStorePolicy from "./OpenAiStorePolicy";

/**
 * Builds a Chat Completions answerer for an `openai-compatible` entry. Everything the SDK would read
 * from the environment (`OPENAI_BASE_URL`, `OPENAI_ORG_ID`, …) is set here instead, so only the
 * entry decides where the data goes and which key is sent.
 */
export default class OpenAiCompatibleAnswererFactory implements AnswererFactoryInterface {
  /** The SDK insists on a key; for a keyless entry this one is set but its header removed. */
  private static readonly NO_KEY = "unused";

  public constructor(
    private readonly _env: Record<string, string | undefined>,
    private readonly _storePolicy: OpenAiStorePolicy,
    private readonly _reader: ChatChunkReader,
    private readonly _errorFetch: ChatErrorFetch,
    private readonly _errorDetail: OpenAiErrorDetail,
    private readonly _logger: LoggerInterface,
  ) {}

  public create(entry: ModelEntryDto): AnswererInterface {
    const sdk = this.sdkClient(entry);
    const client = new ChatClient(sdk, this._reader);
    const errorMapper = new OpenAiErrorMapper(entry.label, entry.keyEnv, this._errorDetail, this._logger);
    const disableStore = this._storePolicy.takesStore(entry.baseUrl);
    return new OpenAiCompatibleAnswerer(client, entry, errorMapper, disableStore);
  }

  private sdkClient(entry: ModelEntryDto): OpenAI {
    const baseURL = entry.baseUrl ?? ModelProviders.OPENAI_BASE_URL;
    const fetch = (input: string | URL | Request, init?: RequestInit): Promise<Response> => this._errorFetch.fetch(input, init);
    if (entry.keyEnv === undefined) {
      const headers = { Authorization: null };
      return new OpenAI({ apiKey: OpenAiCompatibleAnswererFactory.NO_KEY, baseURL, organization: null, project: null, defaultHeaders: headers, fetch });
    }

    const key = this._env[entry.keyEnv] || undefined;
    if (key === undefined) {
      throw new Error(`Model "${entry.id}": ${entry.keyEnv} must be set, in .env or the keyring`);
    }

    return new OpenAI({ apiKey: key, baseURL, organization: null, project: null, fetch });
  }
}
