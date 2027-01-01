/** Runs one git command and resolves with its trimmed stdout; rejects when git fails. */
export default interface GitRunnerInterface {
  run(args: string[], env?: Record<string, string>): Promise<string>;
}
