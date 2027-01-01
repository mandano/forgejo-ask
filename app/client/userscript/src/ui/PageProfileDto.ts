/** What differs in the UI between a PR's "Files changed", a commit page and a file view. */
type PageProfileDto = {
  /** The panel title and badge entry of a question about the whole PR or commit. A file view has none. */
  wholeLabel: string;
  /** The text of the button that asks about the whole PR or commit. */
  buttonLabel: string;
  /** Its tooltip. */
  buttonTitle: string;
  /** Whether an answer can be copied into a review comment; only a PR has review comments. */
  promotable: boolean;
  /** How the panel names the `diff` mode: what it sends on this page. */
  diffModeLabel: string;
  /** Whether a line is named with its side ("new", "old"); a file view has only one. */
  lineSides: boolean;
  /** What an orphaned line thread's title adds. */
  orphanedLabel: string;
};

export default PageProfileDto;
