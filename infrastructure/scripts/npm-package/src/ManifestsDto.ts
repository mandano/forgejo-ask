/** The two generated files of the published package. */
type ManifestsDto = {
  packageJson: Record<string, unknown>;
  shrinkwrap: Record<string, unknown>;
};

export default ManifestsDto;
