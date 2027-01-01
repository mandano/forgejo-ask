import type LocalFolderDto from "./LocalFolderDto";

/** A local working copy with the URLs of its remotes. Kept in memory only. */
type LocalCloneDto = LocalFolderDto & {
  remoteUrls: string[];
};

export default LocalCloneDto;
