import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import type AppContext from "../../src/context/AppContext";
import AppContextLoader from "../../src/context/AppContextLoader";
import type AppRuntime from "../../src/context/AppRuntime";
import CreateCommitPage from "../forgejo/CreateCommitPage";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import CreateAppRuntime from "./CreateAppRuntime";

// Contexts hold linkedom nodes: assert on comparisons, never on the objects (a failing diff can run out of memory).
describe("AppContextLoader", function () {
  const createRuntime = new CreateAppRuntime();
  const PR_PATH = "/spike/demo/pulls/1/files";
  const COMMIT_PATH = "/spike/p11/commit/23c0722";
  const FILE_PATH = "/spike/p11/src/branch/feat/x/src/lib/math.ts";

  function load(overrides: Partial<AppRuntime>): AppContext {
    const runtime = createRuntime.run(overrides);
    const loader = new AppContextLoader(runtime);
    return loader.load();
  }

  function rootless(): AppContext {
    const { document } = parseHTML("<!DOCTYPE html><html><head></head><body></body></html>");
    return load({ document, pathname: PR_PATH });
  }

  it("gives a page context on a PR's files page", function () {
    const document = new CreateDiffPage().run();

    const context = load({ document, pathname: PR_PATH });

    assert.ok(context.page !== undefined);
  });

  it("gives a page context on a commit page", function () {
    const document = new CreateCommitPage().run();

    const context = load({ document, pathname: COMMIT_PATH });

    assert.ok(context.page !== undefined);
  });

  it("gives a page context on a file view", function () {
    const document = new CreateFileViewPage().run();

    const context = load({ document, pathname: FILE_PATH });

    assert.ok(context.page !== undefined);
  });

  it("gives no page context outside a repository", function () {
    const context = load({ pathname: "/explore/repos" });

    assert.ok(context.page === undefined);
  });

  it("gives no repo context outside a repository", function () {
    const context = load({ pathname: "/explore/repos" });

    assert.ok(context.repo === undefined);
  });

  it("gives no page context when the page has no root", function () {
    const context = rootless();

    assert.ok(context.page === undefined);
  });

  it("gives a repo context when the page has no root", function () {
    const context = rootless();

    assert.ok(context.repo !== undefined);
  });
});
