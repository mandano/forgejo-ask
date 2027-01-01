/** Finds the tag of every reference to the browser tests' job image in a text: `forgejo-ask-e2e:1`. */
export default class FindE2eImageTags {
  private static readonly _pattern = /forgejo-ask-e2e:([\w.-]+)/g;

  public run(text: string): string[] {
    const tags: string[] = [];
    for (const match of text.matchAll(FindE2eImageTags._pattern)) {
      const tag = match[1];
      if (tag !== undefined) {
        tags.push(tag);
      }
    }

    return tags;
  }
}
