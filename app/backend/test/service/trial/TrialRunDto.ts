/** How `trial.sh` ended. `output` holds stdout and stderr, `calls` what the `podman` double was called with. */
type TrialRunDto = {
  exitCode: number | undefined;
  output: string;
  calls: string;
};

export default TrialRunDto;
