import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";

/**
 * What the reviewer asks about: a line, the whole file when `line` is missing, or the whole PR
 * when `filePath` is missing too. A line always has a file.
 */
type AskTargetDto = {
  filePath?: string;
  line?: LineAnchorDto;
  /** A line thread whose line is no longer in the diff; `line` is where it used to be. */
  orphaned?: boolean;
};

export default AskTargetDto;
