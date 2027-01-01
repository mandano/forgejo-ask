/** Runs one `git` command in the repository and returns its stdout. Throws when git fails. */
export default interface GitCommandInterface {
  run(args: string[]): string;
}
