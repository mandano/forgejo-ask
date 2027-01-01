/** How the signing script ended. `output` holds stdout and stderr, and what the `npm` double was given. */
type SigningRunDto = {
  exitCode: number | undefined;
  output: string;
};

export default SigningRunDto;
