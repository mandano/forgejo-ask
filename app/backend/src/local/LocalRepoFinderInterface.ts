import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";

/** Local clones of a Forgejo repository; `repo` is the repository's key. */
export default interface LocalRepoFinderInterface {
  /** The clones to offer the browser: ids and labels, never paths. */
  find(repo: string): Promise<LocalRepoDto[]>;
  /** The real path of the clone with this id, from a fresh scan; `undefined` when it is gone. */
  pathOf(repo: string, id: string): Promise<string | undefined>;
}
