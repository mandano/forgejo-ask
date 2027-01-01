/** An error as `execFile` rejects with, carrying extra fields such as `signal`, `code` or `stdout`. */
export default class CreateCommandError {
  public run(fields: Record<string, unknown>, message = "Command failed"): Error {
    const error = new Error(message);
    Object.assign(error, fields);
    return error;
  }
}
