import type ModelEntryDto from "../../src/models/ModelEntryDto";

export default class CreateModelEntry {
  public run(overrides: Partial<ModelEntryDto> = {}): ModelEntryDto {
    return {
      id: "claude-opus-5-5",
      label: "claude-opus-5-5",
      provider: "anthropic",
      model: "claude-opus-5-5",
      effort: "high",
      baseUrl: undefined,
      keyEnv: "ANTHROPIC_API_KEY",
      retention: "Anthropic API",
      ...overrides,
    };
  }
}
