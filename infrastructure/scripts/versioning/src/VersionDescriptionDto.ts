/**
 * A build's version: `version` is numbers only (`1.2.3` or `1.2.3.4`), usable as a userscript
 * `@version` or an extension `version`. `label` adds `+dirty` for uncommitted relevant changes.
 */
type VersionDescriptionDto = {
  version: string;
  label: string;
};

export default VersionDescriptionDto;
