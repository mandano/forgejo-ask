/**
 * A clone of the repository that the backend found on its own disk. The browser never sees its
 * path: `id` means nothing outside that backend, and `label` is the path relative to the
 * configured root it was found below (`projects/foo`).
 */
type LocalRepoDto = {
  id: string;
  label: string;
};

export default LocalRepoDto;
