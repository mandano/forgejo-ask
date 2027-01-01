import type AnswererFactoryInterface from "../models/AnswererFactoryInterface";
import AskStreamer from "../ask/AskStreamer";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import PromptBuilder from "../ask/PromptBuilder";
import type BackendConfig from "../config/BackendConfig";
import type ModelProvider from "../models/ModelProvider";
import ModelRouter from "../models/ModelRouter";
import ProviderAnswererFactory from "../models/ProviderAnswererFactory";
import ClaudeAnswererFactory from "../providers/anthropic/api/ClaudeAnswererFactory";
import ChatChunkReader from "../providers/openai-compatible/ChatChunkReader";
import ChatContentReader from "../providers/openai-compatible/ChatContentReader";
import ChatErrorBodyNormalizer from "../providers/openai-compatible/ChatErrorBodyNormalizer";
import ChatErrorFetch from "../providers/openai-compatible/ChatErrorFetch";
import OpenAiCompatibleAnswererFactory from "../providers/openai-compatible/OpenAiCompatibleAnswererFactory";
import OpenAiErrorDetail from "../providers/openai-compatible/OpenAiErrorDetail";
import OpenAiStorePolicy from "../providers/openai-compatible/OpenAiStorePolicy";
import type AppRuntime from "./AppRuntime";
import type AskContext from "./AskContext";

/** The `diff` mode with any listed model: the diff and the question go to the model's API, nothing is checked out. */
export default class DiffModeContext {
  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _ask: AskContext,
  ) {}

  /** Builds every model's answerer now, so a missing key stops the backend at startup instead of failing the first question. */
  public streamer(): AskStreamerInterface {
    const anthropic = new ClaudeAnswererFactory(this._runtime.env);
    const openAiCompatible = this.openAiCompatibleFactory();
    const factories = new Map<ModelProvider, AnswererFactoryInterface>([
      ["anthropic", anthropic],
      ["openai-compatible", openAiCompatible],
    ]);
    const answerers = new ProviderAnswererFactory(factories);
    const prompts = new PromptBuilder(this._ask.formatter);
    const models = this._config.models;
    const modelStreamers = new Map<string, AskStreamerInterface>();
    for (const entry of models.entries) {
      const answerer = answerers.create(entry);
      const modelStreamer = new AskStreamer(prompts, answerer, this._ask.errors);
      modelStreamers.set(entry.id, modelStreamer);
    }

    return new ModelRouter(models.defaultEntry.id, modelStreamers);
  }

  /**
   * Chat Completions endpoints. Answer text may come as a string or as a list of text and thinking
   * parts. Error bodies are put in OpenAI's shape, so the provider's reason reaches the log (never
   * the browser).
   */
  private openAiCompatibleFactory(): OpenAiCompatibleAnswererFactory {
    const contentReader = new ChatContentReader();
    const chunkReader = new ChatChunkReader(contentReader);
    const normalizer = new ChatErrorBodyNormalizer();
    const errorFetch = new ChatErrorFetch(this._runtime.fetch, normalizer);
    const storePolicy = new OpenAiStorePolicy();
    const errorDetail = new OpenAiErrorDetail();
    return new OpenAiCompatibleAnswererFactory(this._runtime.env, storePolicy, chunkReader, errorFetch, errorDetail, this._runtime.logger);
  }
}
