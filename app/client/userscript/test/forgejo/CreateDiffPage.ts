import { parseHTML } from "linkedom";

/**
 * A trimmed copy of Forgejo 15.0.11's "Files changed" markup:
 * one file in unified view and one in split view.
 */
export default class CreateDiffPage {
  public run(): Document {
    const { document } = parseHTML(`<!DOCTYPE html><html><body>
<div id="diff-file-boxes">
  <div class="diff-file-box diff-box file-content" id="diff-a" data-old-filename="src/Greeter.ts" data-new-filename="src/Greeter.ts">
    <h4 class="diff-file-header"><div class="diff-file-name">src/Greeter.ts</div><div class="diff-file-header-actions"><a class="ui basic tiny button">View file</a></div></h4>
    <div class="diff-file-body"><div id="diff-source-a" class="file-body file-code code-diff code-diff-unified">
      <table class="chroma" data-path="src/Greeter.ts"><tbody>
        <tr class="tag-code nl-0 ol-0" data-line-type="tag"><td colspan="2" class="lines-num"></td><td class="chroma lines-code blob-hunk"><code class="code-inner">@@ -1,8 +1,11 @@</code></td></tr>
        <tr class="same-code nl-1 ol-1" data-line-type="same"><td class="lines-num lines-num-old" data-line-num="1"></td><td class="lines-num lines-num-new" data-line-num="1"></td><td class="chroma lines-code"><code class="code-inner">export default class Greeter {</code></td></tr>
        <tr class="del-code nl-2 ol-2" data-line-type="del"><td class="lines-num lines-num-old" data-line-num="2"></td><td class="lines-num lines-num-new" data-line-num=""></td><td class="chroma lines-code"><code class="code-inner">  old</code></td></tr>
        <tr class="add-code nl-3 ol-3" data-line-type="add"><td class="lines-num lines-num-old" data-line-num=""></td><td class="lines-num lines-num-new" data-line-num="2"></td><td class="chroma lines-code"><code class="code-inner">  new</code></td></tr>
      </tbody></table>
    </div></div>
  </div>
  <div class="diff-file-box diff-box file-content" id="diff-b" data-old-filename="src/config.json" data-new-filename="src/config.json">
    <h4 class="diff-file-header"><div class="diff-file-name">src/config.json</div><div class="diff-file-header-actions"></div></h4>
    <div class="diff-file-body"><div id="diff-source-b" class="file-body file-code code-diff code-diff-split">
      <table class="chroma" data-path="src/config.json"><tbody>
        <tr class="del-code nl-2 ol-2" data-line-type="del">
          <td class="lines-num lines-num-old del-code" data-line-num="5"></td><td class="lines-code lines-code-old del-code"><code class="code-inner">a</code></td>
          <td class="lines-num lines-num-new add-code" data-line-num="6"></td><td class="lines-code lines-code-new add-code"><code class="code-inner">b</code></td>
        </tr>
        <tr class="add-code nl-4 ol-4" data-line-type="add">
          <td class="lines-num lines-num-old" data-line-num=""></td><td class="lines-code lines-code-old"><code class="code-inner"></code></td>
          <td class="lines-num lines-num-new" data-line-num="7"></td><td class="lines-code lines-code-new"><code class="code-inner">c</code></td>
        </tr>
      </tbody></table>
    </div></div>
  </div>
</div>
</body></html>`);
    return document;
  }
}
