/**
 * A trimmed copy of Forgejo 15.0.11's PR conversation page (`/{owner}/{repo}/pulls/{n}`), checked on
 * 2026-12-20: the title heading with its `#n`, and the first comment holding the description both
 * rendered and as hidden raw Markdown.
 */
export default class CreateConversationPage {
  public run(title = "Configurable greeting", description = "Makes it **configurable**."): string {
    return `<!DOCTYPE html><html><body>
<div class="issue-title-header">
  <div class="issue-title" id="issue-title-display">
    <h1 class="tw-break-anywhere">
      ${title}				<span class="index">#1</span>
    </h1>
    <div class="button-row"><button id="issue-title-edit-show" class="ui small basic button">Edit</button></div>
  </div>
</div>
<div class="ui timeline">
  <div class="timeline-item comment first">
    <div class="content comment-container">
      <div class="ui attached segment comment-body">
        <div class="render-content markup"><p>rendered, not raw</p></div>
        <div id="issue-1-raw" class="raw-content tw-hidden">${description}</div>
      </div>
    </div>
  </div>
  <div class="timeline-item comment">
    <div class="render-content markup"><p>A later comment</p></div>
    <div id="issuecomment-2-raw" class="raw-content tw-hidden">A later comment</div>
  </div>
</div>
</body></html>`;
  }
}
