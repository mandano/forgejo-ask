/** A build's version: `version` for the manifest (`0.1.0.3`), `label` with `+dirty` for uncommitted changes. */
type VersionLabelDto = {
  version: string;
  label: string;
};

export default VersionLabelDto;
