/** Where a git remote points, reduced to what identifies a repository on a host. */
type RemoteLocationDto = {
  /** Lower-case host name, without user, scheme or port. */
  host: string;
  /** Lower-case path without leading or trailing `/` and without `.git`, for example `owner/name`. */
  path: string;
};

export default RemoteLocationDto;
