/** The commit and path a file view shows, as its header's links name them. */
type FileCommitDto = {
  /** The full sha. */
  sha: string;
  /** The file's path in the repository. */
  path: string;
};

export default FileCommitDto;
