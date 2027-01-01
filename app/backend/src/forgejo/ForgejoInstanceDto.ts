/** One Forgejo the backend serves. */
type ForgejoInstanceDto = {
  /** The origin of its pages in the browser, for example `https://codeberg.org`. */
  origin: string;
  /** Base URL its repositories are cloned from, without a trailing slash; usually the origin. */
  url: string;
  /** Read-only token for its private repositories; never sent to the browser, to another instance or logged. */
  token?: string;
};

export default ForgejoInstanceDto;
