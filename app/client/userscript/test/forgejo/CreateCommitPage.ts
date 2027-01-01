import { parseHTML } from "linkedom";

/**
 * A trimmed copy of Forgejo 15.0.11's commit page (`/spike/p11/commit/23c0722`, from a test
 * repository), opened with a short sha in the URL: header with message, "Browse source", the bar above the
 * files with "Download diff file", and one file in split view. `body` replaces the message's body;
 * `false` leaves the `pre.commit-body` out, as for a message with only a title.
 */
export default class CreateCommitPage {
  public static readonly SHA = "23c072256a73d2843b3f915a9aa19aca3071a605";

  public run(body: string | false = "Split add and clamp into named steps, add square.\n\nNotes changed too.", links = true): Document {
    const sha = CreateCommitPage.SHA;
    const bodyHtml = body === false ? "" : `<pre class="commit-body">${body}</pre>`;
    const browse = links ? `<a class="ui primary tiny button" href="/spike/p11/src/commit/${sha}">Browse source</a>` : "";
    const download = links ? `<a class="item" href="/spike/p11/commit/${sha}.diff" download="23c072256a.diff">Download diff file</a>` : "";
    const { document } = parseHTML(`<!DOCTYPE html><html><body>
<div class="ui top attached header clearing segment tw-relative commit-header">
  <div class="tw-flex tw-mb-4 tw-gap-1 max-sm:tw-flex-col">
    <h3 class="tw-mb-0 tw-flex-1"><span class="commit-summary" title="Refactor math helpers">Refactor math helpers</span></h3>
    <div class="commit-header-buttons">${browse}</div>
  </div>
  ${bodyHtml}
</div>
<div class="ui attached segment commit-header-row">
  <a class="primary sha label" href="/spike/p11/commit/f765dd9ea203fac22d3ff841abca7f22e21114ee"><span class="shortsha">f765dd9ea2</span></a>
  <span class="primary sha label"><span class="shortsha">23c072256a</span></span>
</div>
<div id="commit-notes-edit-area"><form id="commit-notes-edit-form" class="ui form" action="/spike/p11/commit/23c0722/notes" method="post"></form></div>
<div class="diff-detail-box diff-box">
  <div class="diff-detail-actions button-row">
    <div class="ui dropdown tiny basic button" data-tooltip-content="Diff options"><div class="menu">${download}</div></div>
  </div>
</div>
<div id="diff-file-boxes" class="sixteen wide column">
  <div class="diff-file-box diff-box file-content" id="diff-56f1" data-old-filename="docs/notes.txt" data-new-filename="docs/notes.txt">
    <h4 class="diff-file-header"><div class="diff-file-name">docs/notes.txt</div><div class="diff-file-header-actions"><a class="ui basic tiny button" rel="nofollow" href="/spike/p11/src/commit/${sha}/docs/notes.txt">View file</a></div></h4>
    <div class="diff-file-body"><div id="diff-source-56f1" class="file-body file-code code-diff code-diff-split">
      <table class="chroma" data-new-comment-url="/files/reviews/new_comment?before_commit_id=&amp;after_commit_id=${sha}" data-path="docs/notes.txt"><tbody>
        <tr class="tag-code nl-0 ol-0" data-line-type="tag"><td class="lines-num lines-num-old"></td><td colspan="6" class="lines-code lines-code-old"><code class="code-inner">@ -1,3 +1,3 @@</code></td></tr>
        <tr class="same-code nl-1 ol-1" data-line-type="same">
          <td class="lines-num lines-num-old" data-line-num="1"></td><td class="lines-code lines-code-old"><code class="code-inner">Plain text notes.</code></td>
          <td class="lines-num lines-num-new" data-line-num="1"></td><td class="lines-code lines-code-new"><code class="code-inner">Plain text notes.</code></td>
        </tr>
        <tr class="del-code nl-2 ol-2" data-line-type="del">
          <td class="lines-num lines-num-old del-code" data-line-num="2"></td><td class="lines-code lines-code-old del-code"><code class="code-inner">Line two.</code></td>
          <td class="lines-num lines-num-new add-code" data-line-num="2"></td><td class="lines-code lines-code-new add-code"><code class="code-inner">Line two, changed.</code></td>
        </tr>
      </tbody></table>
    </div></div>
  </div>
</div>
</body></html>`);
    return document;
  }
}
