import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import RequestDetails from "../../src/ui/RequestDetails";
import RequestFormatter from "../../src/ui/RequestFormatter";

describe("RequestDetails", function () {
  const { window, document } = parseHTML("<html><body></body></html>");
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/v1/questions", headers: {}, body: '{"question":"<b>Why?</b>"}' };

  function setup(): RequestDetails {
    return new RequestDetails(document, new RequestFormatter());
  }

  /** What the browser sends once it has expanded or collapsed the element. */
  function toggle(details: HTMLElement): void {
    const event = new window.Event("toggle");
    details.dispatchEvent(event);
  }

  it("starts collapsed, without the request's text", function () {
    const details = setup().render(request);

    assert.strictEqual(details.outerHTML, '<details class="forgejo-ask-request"><summary>Show request</summary><pre></pre></details>');
  });

  it("shows the request as text once expanded", function () {
    const details = setup().render(request);

    toggle(details);

    const pre = details.querySelector("pre");
    if (pre === null) {
      assert.fail("the details should hold the request");
    }
    assert.strictEqual(pre.textContent, new RequestFormatter().format(request));
  });

  it("shows markup in the request as text, not as HTML", function () {
    const details = setup().render(request);

    toggle(details);

    assert.strictEqual(details.querySelectorAll("b").length, 0);
  });

  it("keeps a request's element, so it stays expanded when the panel is redrawn", function () {
    const requests = setup();
    const first = requests.render(request);

    const again = requests.render(request);

    assert.ok(first === again);
  });

  it("gives each request its own element", function () {
    const requests = setup();
    const first = requests.render(request);

    const other = requests.render({ ...request });

    assert.ok(first !== other);
  });
});
