import type AskMode from "./AskMode";

/** Narrows an untrusted value to an `AskMode`. */
export default class AskModeGuard {
  public static readonly MODES: readonly AskMode[] = ["diff", "checkout", "working-copy"];

  public check(value: unknown): AskMode | undefined {
    for (const mode of AskModeGuard.MODES) {
      if (mode === value) {
        return mode;
      }
    }

    return undefined;
  }
}
