import assert from "node:assert";
import { describe, it } from "node:test";
import CreateAppRuntime from "userscript/test/context/CreateAppRuntime";
import CreateContentPage from "./CreateContentPage";

describe("ContentContext", function () {
  const createPage = new CreateContentPage();
  const siteKey = `site:${CreateAppRuntime.ORIGIN}`;
  const threadKey = "forgejo-ask:spike/demo:1:src/a.ts:right3";

  it("offers the popups in the toolbar menu on an added site", async function () {
    const { context, messages, area } = createPage.run();
    area.values.set(siteKey, "added");

    await context.start();

    assert.strictEqual(messages.deliver("open-threads"), true);
  });

  it("does nothing on a site that wasn't added", async function () {
    const { context, messages } = createPage.run();

    await context.start();

    assert.strictEqual(messages.deliver("open-threads"), undefined);
  });

  it("deletes the threads of a removed site", async function () {
    const { context, area, localStorage } = createPage.run();
    area.values.set(siteKey, "leaving");
    localStorage.setItem(threadKey, "{}");

    await context.start();

    assert.strictEqual(localStorage.length, 0);
  });

  it("gives the userscript's code a storage that takes no thread on a site that wasn't added", function () {
    const { context, localStorage } = createPage.run();

    context.runtime.localStorage.setItem(threadKey, "{}");

    assert.strictEqual(localStorage.length, 0);
  });

  it("names the extension as the product", function () {
    const { context } = createPage.run();

    assert.strictEqual(context.runtime.platform.product, "extension");
  });

  it("shares one value store", function () {
    const { context } = createPage.run();

    assert.ok(context.values === context.values);
  });

  it("shares one site list", function () {
    const { context } = createPage.run();

    assert.ok(context.sites === context.sites);
  });

  it("shares one runtime", function () {
    const { context } = createPage.run();

    assert.ok(context.runtime === context.runtime);
  });
});
