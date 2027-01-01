/** `repo` is the repository's key (`ForgejoInstances.keyOf`). */
type RepoResultDto = { valid: true; repo: string } | { valid: false; error: string };

export default RepoResultDto;
