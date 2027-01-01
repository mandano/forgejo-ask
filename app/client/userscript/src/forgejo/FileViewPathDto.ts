import type RefKind from "@forgejo-ask/shared/RefKind";

/** A file view's path, split as far as the URL alone allows. */
type FileViewPathDto = {
  owner: string;
  repo: string;
  refKind: RefKind;
  /** `{ref}/{path}`, decoded: a branch or tag name may hold `/`, so only the page tells where the ref ends. */
  refAndPath: string;
};

export default FileViewPathDto;
