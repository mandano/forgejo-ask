import type PageLocationDto from "../forgejo/PageLocationDto";
import ModeLabels from "./ModeLabels";
import type PageProfileDto from "./PageProfileDto";

/** The UI texts and rules of each page kind. */
export default class PageProfiles {
  public static readonly PR: PageProfileDto = {
    wholeLabel: "Whole pull request",
    buttonLabel: "Ask about PR",
    buttonTitle: "Ask the agent privately about the whole pull request. Nothing is posted to Forgejo.",
    promotable: true,
    diffModeLabel: ModeLabels.DIFF,
    lineSides: true,
    orphanedLabel: "line no longer in the diff",
  };

  public static readonly COMMIT: PageProfileDto = {
    wholeLabel: "Whole commit",
    buttonLabel: "Ask about commit",
    buttonTitle: "Ask the agent privately about the whole commit. Nothing is posted to Forgejo.",
    promotable: false,
    diffModeLabel: ModeLabels.DIFF,
    lineSides: true,
    orphanedLabel: "line no longer in the diff",
  };

  /** A file view has no page button; it asks about a line or the whole file. */
  public static readonly FILE: PageProfileDto = {
    wholeLabel: "Whole file",
    buttonLabel: "Ask about this file",
    buttonTitle: "Ask the agent privately about this file. Nothing is posted to Forgejo.",
    promotable: false,
    diffModeLabel: "only this file",
    lineSides: false,
    orphanedLabel: "line no longer in the file",
  };

  public for(location: PageLocationDto): PageProfileDto {
    if (location.kind === "pr") {
      return PageProfiles.PR;
    }

    return location.kind === "commit" ? PageProfiles.COMMIT : PageProfiles.FILE;
  }
}
