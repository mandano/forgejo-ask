import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import BackendCapabilities from "../../src/app/BackendCapabilities";
import PageStarts from "../../src/app/PageStarts";
import type PageLocationDto from "../../src/forgejo/PageLocationDto";
import CapabilitiesClient from "../backend/CapabilitiesClient";
import PageStart from "../ui/PageStart";
import CreateCapabilities from "./CreateCapabilities";
import ThreadRelocation from "./ThreadRelocation";

type Started = { diff: number; file: number; relocations: number };

describe("PageStarts", function () {
  const { document } = parseHTML('<div id="diff-file-boxes"></div>');
  const pr: PageLocationDto = { kind: "pr", owner: "spike", repo: "demo", number: 1 };
  const commit: PageLocationDto = { kind: "commit", owner: "spike", repo: "p11", sha: "c".repeat(40) };
  const fileAtCommit: PageLocationDto = { kind: "file", owner: "spike", repo: "p11", refKind: "commit", ref: "c".repeat(40), sha: "c".repeat(40), path: "a.ts" };
  const fileOnBranch: PageLocationDto = { kind: "file", owner: "spike", repo: "p11", refKind: "branch", ref: "main", sha: "c".repeat(40), path: "a.ts" };

  async function start(location: PageLocationDto): Promise<Started> {
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    const reply = new CreateCapabilities().run();
    const client = new CapabilitiesClient(reply);
    const capabilities = new BackendCapabilities(client, "spike/p11");
    const diffStart = new PageStart();
    const fileStart = new PageStart();
    const relocation = new ThreadRelocation();
    const starts = new PageStarts(capabilities, diffStart, fileStart, relocation);

    const pageStart = starts.for(location);
    pageStart.start(root);
    await new Promise((resolve) => setImmediate(resolve));

    return { diff: diffStart.roots.length, file: fileStart.roots.length, relocations: relocation.runs };
  }

  it("starts the diff on a PR page", async function () {
    const started = await start(pr);

    assert.deepStrictEqual([started.diff, started.file], [1, 0]);
  });

  it("relocates the threads on a PR page", async function () {
    const started = await start(pr);

    assert.strictEqual(started.relocations, 1);
  });

  it("starts the diff on a commit page", async function () {
    const started = await start(commit);

    assert.deepStrictEqual([started.diff, started.file], [1, 0]);
  });

  it("does not relocate the threads on a commit page", async function () {
    const started = await start(commit);

    assert.strictEqual(started.relocations, 0);
  });

  it("starts the file on a file view at a commit", async function () {
    const started = await start(fileAtCommit);

    assert.deepStrictEqual([started.diff, started.file], [0, 1]);
  });

  it("does not relocate the threads on a file view at a commit", async function () {
    const started = await start(fileAtCommit);

    assert.strictEqual(started.relocations, 0);
  });

  it("starts the file on a file view of a branch", async function () {
    const started = await start(fileOnBranch);

    assert.deepStrictEqual([started.diff, started.file], [0, 1]);
  });

  it("relocates the threads on a file view of a branch", async function () {
    const started = await start(fileOnBranch);

    assert.strictEqual(started.relocations, 1);
  });

  it("waits for the backend before it starts a commit page", async function () {
    const root = document.createElement("div");
    const client = new CapabilitiesClient("unreachable");
    const capabilities = new BackendCapabilities(client, "spike/p11");
    const diffStart = new PageStart();
    const fileStart = new PageStart();
    const relocation = new ThreadRelocation();
    const starts = new PageStarts(capabilities, diffStart, fileStart, relocation);

    const pageStart = starts.for(commit);
    pageStart.start(root);
    await new Promise((resolve) => setImmediate(resolve));

    assert.strictEqual(diffStart.roots.length, 0);
  });
});
