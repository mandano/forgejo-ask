import StubBoundingBox from "./StubBoundingBox";

/** Puts a comment row with an open form below a code row, as Forgejo does, `top` pixels down the viewport. */
export default class InsertCommentRow {
  public run(codeRow: Element, top: number, height: number): Element {
    const document = codeRow.ownerDocument;
    const row = document.createElement("tr");
    row.className = "add-comment";
    row.innerHTML = '<td class="add-comment-left add-comment-right" colspan="5"><form><textarea name="content"></textarea></form></td>';
    codeRow.after(row);
    new StubBoundingBox().run(row, top, 0, 900, height);
    return row;
  }
}
