import assert from "node:assert";
import { describe, it } from "node:test";
import SitePurge from "../../src/trust/SitePurge";
import CreateOpenThreadsList from "../threads/CreateOpenThreadsList";
import CreateSiteTrust from "./CreateSiteTrust";

describe("SitePurge", function () {
  const createTrust = new CreateSiteTrust();
  const createThreads = new CreateOpenThreadsList();

  it("deletes the threads of a site whose trust was removed", function () {
    const trust = createTrust.run();
    trust.untrust(CreateSiteTrust.HERE);
    const { list, storage } = createThreads.run();
    storage.setItem(CreateOpenThreadsList.PR_KEY, "text of a conversation");

    new SitePurge(trust, list).run();

    assert.strictEqual(storage.length, 0);
  });

  it("deletes the threads on demand without a noted purge", function () {
    const { list, storage } = createThreads.run();
    storage.setItem(CreateOpenThreadsList.PR_KEY, "text of a conversation");

    new SitePurge(createTrust.run(), list).clear();

    assert.strictEqual(storage.length, 0);
  });

  it("purges once", function () {
    const trust = createTrust.run();
    trust.untrust(CreateSiteTrust.HERE);
    const { list } = createThreads.run();

    new SitePurge(trust, list).run();

    assert.strictEqual(trust.needsPurge, false);
  });

  it("keeps the threads of any other site", function () {
    const trust = createTrust.run();
    const { list, storage } = createThreads.run();
    storage.setItem(CreateOpenThreadsList.PR_KEY, "text of a conversation");

    new SitePurge(trust, list).run();

    assert.strictEqual(storage.length, 1);
  });
});
