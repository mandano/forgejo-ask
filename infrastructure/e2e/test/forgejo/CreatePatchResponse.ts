/** A `fetch` answer with a PR's patch of one commit, as Forgejo's `pulls/{n}.patch` gives it. */
export default class CreatePatchResponse {
  public run(commit: string): () => Response {
    return function () {
      return new Response(`From ${commit} Mon Sep 17 00:00:00 2001\nFrom: Fixture <fixture@example.invalid>\n`);
    };
  }
}
