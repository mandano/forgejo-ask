import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import type SiteTrust from "../../src/trust/SiteTrust";
import SitesSection from "../../src/ui/SitesSection";
import CreateSiteTrust from "../trust/CreateSiteTrust";
import CreateSitesSection from "./CreateSitesSection";
import DispatchClick from "./DispatchClick";

describe("SitesSection", function () {
  const click = new DispatchClick();
  let trust: SiteTrust;

  beforeEach(function () {
    trust = new CreateSiteTrust().run();
  });

  function build(): Element {
    const { document } = parseHTML("<html><body></body></html>");
    const section = new CreateSitesSection().run(document, trust);
    const element = section.build();
    document.body.append(element);
    return element;
  }

  function button(section: Element, label: string): Element {
    for (const candidate of section.querySelectorAll("button")) {
      if (candidate.textContent === label) {
        return candidate;
      }
    }

    throw new Error(`the section should have the button ${label}`);
  }

  function labels(section: Element): string[] {
    return Array.from(section.querySelectorAll("button"), (candidate) => candidate.textContent);
  }

  it("says that no site is trusted yet", function () {
    assert.ok(build().textContent.includes(SitesSection.NONE));
  });

  it("lists a trusted site with a button to remove it", function () {
    trust.trust();

    assert.deepStrictEqual(labels(build()), ["Remove", "Switch off on this site"]);
  });

  it("names the trusted site", function () {
    trust.trust();

    const name = build().querySelector("li span");
    assert.strictEqual(name === null ? "" : name.textContent, CreateSiteTrust.HERE);
  });

  it("removes a site's trust", function () {
    trust.trust();

    click.run(button(build(), "Remove"));

    assert.strictEqual(trust.state, "untrusted");
  });

  it("is drawn again after a removal", function () {
    trust.trust();
    const section = build();

    click.run(button(section, "Remove"));

    assert.deepStrictEqual(labels(section), ["Switch off on this site"]);
  });

  it("switches this site off", function () {
    click.run(button(build(), "Switch off on this site"));

    assert.strictEqual(trust.state, "off");
  });

  it("offers only to switch a switched-off site back on", function () {
    trust.switchOff();

    assert.deepStrictEqual(labels(build()), ["Switch on"]);
  });

  it("switches a site back on", function () {
    trust.switchOff();

    click.run(button(build(), "Switch on"));

    assert.strictEqual(trust.state, "untrusted");
  });
});
