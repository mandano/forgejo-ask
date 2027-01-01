/** A git working copy found below one of the configured roots. */
type LocalFolderDto = {
  /** Real path, every link resolved. Never leaves the backend. */
  path: string;
  /** The path relative to the root it was found below, safe to show in the browser. */
  label: string;
};

export default LocalFolderDto;
