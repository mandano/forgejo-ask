/** How a command ended: not started (not installed), or its exit code and output. */
type CommandResultDto =
  | { started: false }
  | { started: true; exitCode: number; stdout: string };

export default CommandResultDto;
