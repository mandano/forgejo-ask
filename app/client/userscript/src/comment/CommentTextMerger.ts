/** Adds a draft to what the reviewer already typed into the comment box, without replacing it. */
export default class CommentTextMerger {
  public merge(existing: string, draft: string): string {
    const kept = existing.trimEnd();
    return kept === "" ? draft : `${kept}\n\n${draft}`;
  }
}
