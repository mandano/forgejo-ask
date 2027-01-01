import assert from "node:assert";
import StubBoundingBox from "./StubBoundingBox";

/** The diff page's first added row, given a layout box, as a visible line would have. */
export default class CreateShownRow {
  public run(document: Document): Element {
    const row = document.querySelector("tr[data-line-type=add]");
    if (row === null) {
      assert.fail("the fixture should have an added line");
    }

    new StubBoundingBox().run(row, 100, 0, 900, 20);
    return row;
  }
}
