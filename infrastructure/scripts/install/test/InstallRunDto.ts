/** How `install.sh` ended. `output` holds stdout and stderr, `calls` what the `podman` double was called with. */
type InstallRunDto = {
  exitCode: number | undefined;
  output: string;
  calls: string;
};

export default InstallRunDto;
