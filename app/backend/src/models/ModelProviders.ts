import type ModelProviderDto from "./ModelProviderDto";

/** The providers a model entry may name. */
export default class ModelProviders {
  /** Where an entry without a `baseUrl` goes, unless `ANTHROPIC_BASE_URL` names another endpoint. */
  public static readonly ANTHROPIC_BASE_URL = "https://api.anthropic.com";
  public static readonly OPENAI_BASE_URL = "https://api.openai.com/v1";

  public static readonly ALL: readonly ModelProviderDto[] = [
    {
      name: "anthropic",
      efforts: ["low", "medium", "high", "xhigh", "max"],
      defaultEffort: "high",
      defaultKeyEnv: "ANTHROPIC_API_KEY",
      defaultRetention: "Anthropic API",
    },
    {
      // Chat Completions' `reasoning_effort`; servers that don't reason get none unless the entry sets it.
      name: "openai-compatible",
      efforts: ["low", "medium", "high"],
      defaultEffort: undefined,
      defaultKeyEnv: "OPENAI_API_KEY",
      defaultRetention: undefined,
    },
  ];

  public find(name: unknown): ModelProviderDto | undefined {
    for (const provider of ModelProviders.ALL) {
      if (provider.name === name) {
        return provider;
      }
    }

    return undefined;
  }

  public names(): string[] {
    const names: string[] = [];
    for (const provider of ModelProviders.ALL) {
      names.push(provider.name);
    }

    return names;
  }
}
