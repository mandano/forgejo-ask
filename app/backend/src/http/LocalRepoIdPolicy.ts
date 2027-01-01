import LocalRepoIds from "../local/LocalRepoIds";

/** Local clone ids are lower-case hex of a fixed length, as `LocalRepoIds` makes them. */
export default class LocalRepoIdPolicy {
  private static readonly PATTERN = new RegExp(`^[0-9a-f]{${LocalRepoIds.LENGTH}}$`);

  public isValid(id: string): boolean {
    return LocalRepoIdPolicy.PATTERN.test(id);
  }
}
