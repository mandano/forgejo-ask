import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoApi from "../../src/forgejo/ForgejoApi";
import CreateFetch from "../CreateFetch";

describe("ForgejoApi", function () {
  const user = { name: "e2e", password: "pw" };
  const pullRequest = { repository: "demo", head: "feature", base: "main", title: "Title", body: "Body" };

  it("signs requests in as the run's admin", async function () {
    const createFetch = new CreateFetch();
    const api = new ForgejoApi(createFetch.run([() => Response.json({})]), "http://127.0.0.1:3100", user);

    await api.createRepository("demo");

    const init = createFetch.callAt(0).init;
    if (init === undefined) {
      assert.fail("fetch should have been called with options");
    }

    const headers = new Headers(init.headers);
    assert.strictEqual(headers.get("authorization"), "Basic ZTJlOnB3");
  });

  it("creates a repository with main as its default branch", async function () {
    const createFetch = new CreateFetch();
    const api = new ForgejoApi(createFetch.run([() => Response.json({})]), "http://127.0.0.1:3100", user);

    await api.createRepository("demo");

    const call = createFetch.callAt(0);
    if (call.init === undefined) {
      assert.fail("fetch should have been called with options");
    }

    assert.deepStrictEqual([call.url, call.init.method, call.init.body], ["http://127.0.0.1:3100/api/v1/user/repos", "POST", "{\"name\":\"demo\",\"default_branch\":\"main\"}"]);
  });

  it("returns the number of an opened PR", async function () {
    const api = new ForgejoApi(new CreateFetch().run([() => Response.json({ number: 7 })]), "http://127.0.0.1:3100", user);

    const number = await api.tryOpenPullRequest(pullRequest);

    assert.strictEqual(number, 7);
  });

  it("returns undefined while Forgejo doesn't know the head branch yet", async function () {
    const api = new ForgejoApi(new CreateFetch().run([() => new Response("", { status: 404 })]), "http://127.0.0.1:3100", user);

    const number = await api.tryOpenPullRequest(pullRequest);

    assert.strictEqual(number, undefined);
  });

  it("throws when Forgejo refuses a call", async function () {
    const api = new ForgejoApi(new CreateFetch().run([() => new Response("taken", { status: 409 })]), "http://127.0.0.1:3100", user);

    await assert.rejects(api.createRepository("demo"), /Forgejo answered 409: taken/);
  });

  it("lists a PR's comments", async function () {
    const createFetch = new CreateFetch();
    const api = new ForgejoApi(createFetch.run([() => Response.json([{ id: 1 }])]), "http://127.0.0.1:3100", user);

    const comments = await api.listIssueComments("demo", 2);

    assert.deepStrictEqual([createFetch.callAt(0).url, comments], ["http://127.0.0.1:3100/api/v1/repos/e2e/demo/issues/2/comments", [{ id: 1 }]]);
  });

  it("lists a PR's reviews", async function () {
    const createFetch = new CreateFetch();
    const api = new ForgejoApi(createFetch.run([() => Response.json([])]), "http://127.0.0.1:3100", user);

    const reviews = await api.listReviews("demo", 2);

    assert.deepStrictEqual([createFetch.callAt(0).url, reviews], ["http://127.0.0.1:3100/api/v1/repos/e2e/demo/pulls/2/reviews", []]);
  });

  it("reads a PR's patch", async function () {
    const createFetch = new CreateFetch();
    const api = new ForgejoApi(createFetch.run([() => new Response("From abc Mon Sep 17 00:00:00 2001\n")]), "http://127.0.0.1:3100", user);

    const patch = await api.pullRequestPatch("demo", 2);

    assert.deepStrictEqual([createFetch.callAt(0).url, patch], ["http://127.0.0.1:3100/api/v1/repos/e2e/demo/pulls/2.patch", "From abc Mon Sep 17 00:00:00 2001\n"]);
  });

  it("throws when the patch can't be read", async function () {
    const api = new ForgejoApi(new CreateFetch().run([() => new Response("gone", { status: 404 })]), "http://127.0.0.1:3100", user);

    await assert.rejects(api.pullRequestPatch("demo", 2), /Forgejo answered 404: gone/);
  });

  it("throws when a list call answers with no list", async function () {
    const api = new ForgejoApi(new CreateFetch().run([() => Response.json({})]), "http://127.0.0.1:3100", user);

    await assert.rejects(api.listReviews("demo", 2), /answered with no list/);
  });
});
