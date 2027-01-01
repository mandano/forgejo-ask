import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import AgentAskStreamer from "../agent/AgentAskStreamer";
import type AgentPromptInterface from "../agent/AgentPromptInterface";
import ToolCallDescriber from "../agent/ToolCallDescriber";
import type ToolPolicyFactoryInterface from "../agent/ToolPolicyFactoryInterface";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import type BackendConfig from "../config/BackendConfig";
import type ModelEffort from "../models/ModelEffort";
import type ModelEntryDto from "../models/ModelEntryDto";
import ModelRouter from "../models/ModelRouter";
import AgentEndpointResolver from "../providers/anthropic/agent/AgentEndpointResolver";
import AgentEnvironment from "../providers/anthropic/agent/AgentEnvironment";
import AgentMessageReader from "../providers/anthropic/agent/AgentMessageReader";
import AgentOptionsFactory from "../providers/anthropic/agent/AgentOptionsFactory";
import ClaudeAgentAnswerer from "../providers/anthropic/agent/ClaudeAgentAnswerer";
import type SessionPlannerInterface from "../sessions/SessionPlannerInterface";
import type AppRuntime from "./AppRuntime";
import type AskContext from "./AskContext";
import type DataContext from "./DataContext";

/**
 * What the agent modes (`checkout`, `working-copy`) share. They run Claude Code, so only Claude
 * models answer in them: one streamer per `anthropic` model.
 */
export default class AgentModeContext {
  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _data: DataContext,
    private readonly _ask: AskContext,
  ) {}

  public streamer(
    planner: SessionPlannerInterface,
    prompts: AgentPromptInterface,
    policies: ToolPolicyFactoryInterface,
    systemPrompt: string,
    failureMessage: string,
  ): AskStreamerInterface {
    const runtime = this._runtime;
    const models = this._config.models;
    // Claude Code gets only the key of the model it runs: every key variable of the catalog is
    // dropped, and the entry's own key and base URL go in as Claude Code's variables.
    const catalogKeyEnvs = models.keyEnvs();
    const endpoints = new AgentEndpointResolver(runtime.env);
    const toolCalls = new ToolCallGuard();
    const describer = new ToolCallDescriber(this._data.system.files, toolCalls);
    const modelStreamers = new Map<string, AskStreamerInterface>();
    for (const entry of models.entries) {
      if (entry.provider !== "anthropic") {
        continue;
      }

      const effort = this.effort(entry);
      const endpoint = endpoints.resolve(entry);
      const environment = new AgentEnvironment(runtime.env, this._data.system.paths, catalogKeyEnvs, endpoint);
      const options = new AgentOptionsFactory(policies, describer, environment, systemPrompt, entry.model, effort);
      const reader = new AgentMessageReader();
      const answerer = new ClaudeAgentAnswerer(runtime.query, options, reader);
      const cleaner = this._data.session.cleaner;
      const modelStreamer = new AgentAskStreamer(planner, prompts, answerer, cleaner, this._ask.errors, runtime.logger, failureMessage);
      modelStreamers.set(entry.id, modelStreamer);
    }

    return new ModelRouter(models.defaultEntry.id, modelStreamers);
  }

  /** The anthropic provider always has an effort (its default is `high`). */
  private effort(entry: ModelEntryDto): ModelEffort {
    if (entry.effort === undefined) {
      throw new Error(`The model "${entry.id}" has no effort`);
    }

    return entry.effort;
  }
}
