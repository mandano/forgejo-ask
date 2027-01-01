import assert from "node:assert";
import { describe, it } from "node:test";
import HtmlParser from "../../src/forgejo/HtmlParser";
import DOMParser from "./DOMParser";

describe("HtmlParser", function () {
  it("parses HTML into a queryable document", function () {
    const parser = new HtmlParser(new DOMParser());

    const page = parser.parse("<!DOCTYPE html><html><body><h1 id='t'>Title</h1></body></html>");

    const heading = page.querySelector("#t");
    if (heading === null) {
      assert.fail("heading should be found");
    }
    assert.strictEqual(heading.textContent, "Title");
  });

  it("parses as HTML, not XML", function () {
    const domParser = new DOMParser();

    new HtmlParser(domParser).parse("<p>x</p>");

    assert.deepStrictEqual(domParser.types, ["text/html"]);
  });
});
