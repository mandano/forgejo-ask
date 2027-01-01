import type AskMode from "@forgejo-ask/shared/AskMode";
import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";

/**
 * The mode to send: the thread's own, else the repository's, else the global default, else the
 * backend's default. A thread keeps its mode; a setting the backend doesn't allow is skipped.
 * Undefined while the backend is unknown and nothing is set: the request then names no mode.
 */
export default class ModeResolver {
  public resolve(
    thread: AskMode | undefined,
    repo: AskMode | undefined,
    global: AskMode | undefined,
    capabilities: CapabilitiesDto | undefined,
  ): AskMode | undefined {
    const chosen = this.chosen(thread, repo, global, capabilities);
    return chosen ?? capabilities?.defaultMode;
  }

  /** The mode of the thread or a setting; undefined when the backend's default applies. */
  public chosen(
    thread: AskMode | undefined,
    repo: AskMode | undefined,
    global: AskMode | undefined,
    capabilities: CapabilitiesDto | undefined,
  ): AskMode | undefined {
    if (thread !== undefined) {
      return thread;
    }

    for (const setting of [repo, global]) {
      if (setting !== undefined && (capabilities === undefined || capabilities.modes.includes(setting))) {
        return setting;
      }
    }

    return undefined;
  }
}
