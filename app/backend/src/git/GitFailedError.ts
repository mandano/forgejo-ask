/** A git command failed. The message names the command, not its output, which may hold a URL. */
export default class GitFailedError extends Error {
  public override readonly name = "GitFailedError";
}
