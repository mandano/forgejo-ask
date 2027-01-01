import { parseHTML } from "linkedom";

/**
 * A trimmed copy of the top of Forgejo 15.0.11's page for a commit opened in a PR's "Commits" tab
 * (`/spike/demo/pulls/1/commits/{sha}`). Unlike a plain commit page it has no "Browse source", its
 * "Download diff file" is the whole PR's, and the commit's own sha label is a link.
 */
export default class CreatePrCommitPage {
  public static readonly SHA = "1d0a5fb4261eca5dcdb223068059f14d400a4a3a";

  public run(): Document {
    const sha = CreatePrCommitPage.SHA;
    const { document } = parseHTML(`<!DOCTYPE html><html><body>
<div class="diff-detail-box diff-box">
  <div class="diff-detail-actions button-row">
    <div class="ui dropdown tiny basic button" data-tooltip-content="Diff options"><div class="menu"><a class="item" href="/spike/demo/pulls/1.diff" download="1.diff">Download diff file</a></div></div>
  </div>
</div>
<div id="diff-container"><div id="diff-content-container">
  <div id="diff-commit-header">
    <div class="ui top attached header clearing segment tw-relative commit-header">
      <h3 class="tw-mb-0 tw-flex-1"><span class="commit-summary" title="configurable greeting">configurable greeting</span></h3>
      <div class="commit-header-buttons"><div class="ui buttons"><a class="ui small button disabled">Next</a></div></div>
    </div>
    <div class="ui attached segment commit-header-row">
      <div class="item"><span>commit</span><a href="/spike/demo/commit/${sha}" class="ui primary sha label"><span class="shortsha">1d0a5fb426</span></a></div>
    </div>
  </div>
  <div id="diff-file-boxes" class="sixteen wide column"></div>
</div></div>
</body></html>`);
    return document;
  }
}
