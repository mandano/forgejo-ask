import { parseHTML } from "linkedom";

/**
 * A trimmed copy of Forgejo 15.0.11's file view (`/spike/p11/src/branch/feat/x/src/lib/math.ts`, from
 * a test repository): the box with the file's header and its actions, and three code rows. `actions`
 * replaces the header's "Raw" and "Permalink" links, `content` the code view, and `boxId` gives the box
 * an id, as Forgejo does for a folder's README (`readme`).
 */
export default class CreateFileViewPage {
  public static readonly SHA = "c22a0ccf30e9fb0415d38b46ede293ca21930c29";
  public static readonly BRANCH_ACTIONS =
    `<a class="ui mini basic button" href="/spike/p11/raw/branch/feat/x/src/lib/math.ts">Raw</a>` +
    `<a class="ui mini basic button" href="/spike/p11/src/commit/${CreateFileViewPage.SHA}/src/lib/math.ts">Permalink</a>`;

  /** A commit view opened with the full sha has no "Permalink"; its "Raw" link holds the sha. */
  public static readonly COMMIT_ACTIONS = `<a class="ui mini basic button" href="/spike/p11/raw/commit/${CreateFileViewPage.SHA}/src/lib/math.ts">Raw</a>`;
  /** Opened with a short sha, the "Raw" link holds the short sha too. */
  public static readonly SHORT_COMMIT_ACTIONS = `<a class="ui mini basic button" href="/spike/p11/raw/commit/c22a0cc/src/lib/math.ts">Raw</a>`;

  public static readonly CODE = `<div class="file-view code-view"><table><tbody>
    <tr><td class="lines-num"><span id="L1" data-line-number="1"></span></td><td rel="L1" class="lines-code chroma"><code class="code-inner">// Small math helpers.</code></td></tr>
    <tr><td class="lines-num"><span id="L2" data-line-number="2"></span></td><td rel="L2" class="lines-code chroma"><code class="code-inner">// Branch feat/x adds this line.</code></td></tr>
    <tr class="active"><td class="lines-num"><span id="L3" data-line-number="3"></span><button class="code-line-button">⋯</button></td><td rel="L3" class="lines-code chroma"><code class="code-inner"></code></td></tr>
  </tbody></table></div>`;

  public static readonly MARKDOWN = `<div class="file-view markup markdown"><h1 id="user-content-p11" dir="auto">p11</h1><p dir="auto">Spike repository.</p></div>`;
  public static readonly IMAGE = `<div class="file-view"><div class="view-raw"><img src="/spike/p11/raw/branch/main/assets/logo.png"></div></div>`;
  public static readonly TOO_LARGE = `<div class="file-view code-view"><table><tbody><tr><td><strong>The file is too large to be shown.</strong></td></tr></tbody></table></div>`;

  public run(actions = CreateFileViewPage.BRANCH_ACTIONS, content = CreateFileViewPage.CODE, boxId = ""): Document {
    const id = boxId === "" ? "" : ` id="${boxId}"`;
    const { document } = parseHTML(`<!DOCTYPE html><html><body>
<div class="repo-button-row">
  <span class="breadcrumb repo-path tw-ml-1"><a class="section" href="/spike/p11/src/branch/feat/x" title="p11">p11</a>
    <button class="btn interact-fg tw-p-2" data-clipboard-text="src/lib/math.ts" data-tooltip-content="Copy path"></button></span>
</div>
<div${id} class="tab-size-4 non-diff-file-content">
  <h4 class="file-header ui top attached header tw-flex tw-items-center tw-justify-between tw-flex-wrap">
    <div class="file-header-left tw-flex tw-items-center tw-pr-4 tw-flex-wrap tw-gap-2"><div class="file-info tw-font-mono"><div class="file-info-entry">47 lines</div></div></div>
    <div class="file-header-right file-actions tw-flex tw-items-center tw-flex-wrap">
      <div class="ui buttons tw-mr-1">${actions}</div>
    </div>
  </h4>
  <div class="ui bottom attached table unstackable segment">${content}</div>
</div>
</body></html>`);
    return document;
  }
}
