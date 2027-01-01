/** How the script ended. `output` holds stdout and stderr, `calls` what the doubles of its programs were called with. */
type ServiceRunDto = {
  exitCode: number | undefined;
  output: string;
  calls: string[];
};

export default ServiceRunDto;
