import type RefKind from "@forgejo-ask/shared/RefKind";

/** A file view (`/{owner}/{repo}/src/{branch|tag|commit}/{ref}/{path}`). */
type FileLocationDto = {
  kind: "file";
  owner: string;
  repo: string;
  refKind: RefKind;
  /** The branch or tag name; for a commit view the full sha. */
  ref: string;
  /** The full sha of the commit the page shows, read from the page. */
  sha: string;
  /** The file's path in the repository. */
  path: string;
};

export default FileLocationDto;
