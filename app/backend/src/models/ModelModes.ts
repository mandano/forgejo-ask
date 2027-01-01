import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelEntryDto from "./ModelEntryDto";

/**
 * Which modes a model can answer in. The agent modes run Claude Code, so only `anthropic` models
 * serve them; every model serves `diff`.
 */
export default class ModelModes {
  public serves(entry: ModelEntryDto, mode: AskMode): boolean {
    return mode === "diff" || entry.provider === "anthropic";
  }

  /** The enabled modes the model serves, in the order they are enabled. */
  public of(entry: ModelEntryDto, enabled: readonly AskMode[]): AskMode[] {
    const modes: AskMode[] = [];
    for (const mode of enabled) {
      if (this.serves(entry, mode)) {
        modes.push(mode);
      }
    }

    return modes;
  }
}
