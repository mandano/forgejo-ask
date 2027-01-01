import type FileTextDto from "./FileTextDto";
import type RefKind from "./RefKind";

/**
 * A question about a file or one of its lines, as a file view shows it
 * (`/{owner}/{repo}/src/{branch|tag|commit}/{ref}/{path}`). The question's `filePath` names the file;
 * its `line`, if any, is always on the `right` side.
 */
type FileTargetDto = {
  kind: "file";
  refKind: RefKind;
  /** The branch or tag name, or for a commit view the sha as the page shows it. */
  ref: string;
  /** The full sha of the commit the page shows: 40 or 64 lowercase hex digits. */
  sha: string;
  /** The file's text for the `diff` mode. Missing when the file is too large to send, or not needed. */
  text?: FileTextDto;
};

export default FileTargetDto;
