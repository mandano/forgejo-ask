/** A session can't be set up for a reason the reviewer can fix; the message is shown to them and names no local path. */
export default class SessionUnavailableError extends Error {
  public override readonly name = "SessionUnavailableError";
}
