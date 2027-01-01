/** Finds the userscript's keys among a page's `localStorage` keys; after Resolve there must be none. */
export default class LeftoverCheck {
  private static readonly PREFIX = "forgejo-ask";

  public leftovers(keys: string[]): string[] {
    return keys.filter(function (key) {
      return key.startsWith(LeftoverCheck.PREFIX);
    });
  }
}
