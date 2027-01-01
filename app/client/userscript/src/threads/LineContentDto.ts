/**
 * What a line thread's line said when the thread got its first answer, so the thread can find
 * its line again after a force-push or rebase. Context lines are taken from the same side of the
 * same file; `before` starts with the line just above, `after` with the line just below.
 */
type LineContentDto = {
  text: string;
  before: string[];
  after: string[];
};

export default LineContentDto;
