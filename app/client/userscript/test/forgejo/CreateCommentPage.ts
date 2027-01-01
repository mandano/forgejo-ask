import { parseHTML } from "linkedom";

/**
 * A signed-in "Files changed" page of Forgejo 15.0.11, trimmed to what the comment box needs:
 * "+" buttons in a unified and a split file, and one line with an existing conversation whose
 * reply form is still hidden.
 */
export default class CreateCommentPage {
  public run(): Window & typeof globalThis {
    const { window } = parseHTML(`<!DOCTYPE html><html><body>
<div id="diff-file-boxes">
  <div class="diff-file-box" data-old-filename="src/Greeter.ts" data-new-filename="src/Greeter.ts">
    <div class="file-body code-diff code-diff-unified">
      <table class="chroma" data-path="src/Greeter.ts" data-new-comment-url="/new"><tbody>
        <tr data-line-type="same"><td class="lines-num lines-num-old" data-line-num="1"></td><td class="lines-num lines-num-new" data-line-num="1"></td><td class="lines-code"><button class="add-code-comment" data-side="right" data-idx="1"></button><code class="code-inner">class Greeter {</code></td></tr>
        <tr data-line-type="del"><td class="lines-num lines-num-old" data-line-num="2"></td><td class="lines-num lines-num-new" data-line-num=""></td><td class="lines-code"><button class="add-code-comment" data-side="left" data-idx="2"></button><code class="code-inner">  old</code></td></tr>
        <tr data-line-type="add"><td class="lines-num lines-num-old" data-line-num=""></td><td class="lines-num lines-num-new" data-line-num="2"></td><td class="lines-code"><button class="add-code-comment" data-side="right" data-idx="2"></button><code class="code-inner">  new</code></td></tr>
        <tr data-line-type="add"><td class="lines-num lines-num-old" data-line-num=""></td><td class="lines-num lines-num-new" data-line-num="3"></td><td class="lines-code"><button class="add-code-comment tw-invisible" data-side="right" data-idx="3"></button><code class="code-inner">  discussed</code></td></tr>
        <tr class="add-comment" data-line-type="add"><td class="add-comment-left add-comment-right" colspan="5">
          <div class="conversation-holder"><div class="comment-code-cloud">
            <button class="comment-form-reply">Reply</button>
            <form class="ui form tw-hidden comment-form"><textarea name="content"></textarea></form>
          </div></div>
        </td></tr>
      </tbody></table>
    </div>
  </div>
  <div class="diff-file-box" data-old-filename="src/config.json" data-new-filename="src/config.json">
    <div class="file-body code-diff code-diff-split">
      <table class="chroma" data-path="src/config.json" data-new-comment-url="/new"><tbody>
        <tr data-line-type="same">
          <td class="lines-num lines-num-old" data-line-num="1"></td><td class="lines-code lines-code-old"><button class="add-code-comment" data-side="left" data-idx="1"></button><code class="code-inner">{</code></td>
          <td class="lines-num lines-num-new" data-line-num="1"></td><td class="lines-code lines-code-new"><button class="add-code-comment" data-side="right" data-idx="1"></button><code class="code-inner">{</code></td>
        </tr>
      </tbody></table>
    </div>
  </div>
</div>
</body></html>`);
    return window;
  }
}
