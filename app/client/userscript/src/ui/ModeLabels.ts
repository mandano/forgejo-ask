import type AskMode from "@forgejo-ask/shared/AskMode";
import type BackendOutage from "../backend/BackendOutage";
import type OutageLabels from "./OutageLabels";

/**
 * How a mode is named in the panel and the settings, so you always know what is being sent. The
 * `diff` mode's name can be given, since a file view sends the file instead of a diff.
 */
export default class ModeLabels {
  public static readonly DIFF = "only the diff";
  /** No mode is set, outside a pull request, where the backend isn't asked. */
  public static readonly UNASKED_DEFAULT = "default (set by the backend)";
  public static readonly SAME_AS_ABOVE = "same as above";

  private readonly _texts: Record<AskMode, string>;

  public constructor(
    private readonly _outages: OutageLabels,
    diffText = ModeLabels.DIFF,
  ) {
    this._texts = {
      diff: diffText,
      checkout: "checkout",
      "working-copy": "your working copy",
    };
  }

  public text(mode: AskMode): string {
    return this._texts[mode];
  }

  /**
   * Names the backend's default mode as the default, so it is clear what an unset mode sends. While the
   * backend didn't say which one it uses, the label says why (`outage`).
   */
  public defaultText(backendDefault: AskMode | undefined, outage: BackendOutage | undefined): string {
    if (backendDefault === undefined) {
      const reason = this._outages.reason(outage);
      return `default (${reason})`;
    }

    return `${this._texts[backendDefault]} (default)`;
  }

  /** The repository's unset mode, naming the mode it falls back to when that is known. */
  public sameAsAbove(inherited: AskMode | undefined): string {
    return inherited === undefined ? ModeLabels.SAME_AS_ABOVE : `${ModeLabels.SAME_AS_ABOVE} (${this._texts[inherited]})`;
  }
}
