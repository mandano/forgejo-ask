import assert from "node:assert";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import GitRunner from "../../src/git/GitRunner";
import SessionExpiry from "../../src/sessions/SessionExpiry";
import SessionUnavailableError from "../../src/sessions/SessionUnavailableError";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateLocalClone from "../git/CreateLocalClone";
import CreateOriginRepo from "../git/CreateOriginRepo";
import CreateRepoSnapshot from "../git/CreateRepoSnapshot";
import LocalRepoFinder from "../local/LocalRepoFinder";
import CreateSessionWorld from "./CreateSessionWorld";
import type { SessionWorld } from "./CreateSessionWorld";

describe("SessionPlanner", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const [firstId, secondId] = CreateSessionWorld.IDS;
  const localRepoId = "0123456789abcdef0123456789abcdef";
  const git = new GitRunner(process.env);

  afterEach(async function () {
    await temp.remove();
  });

  async function createWorld(): Promise<SessionWorld> {
    const origin = await temp.run();
    const data = await temp.run();
    return new CreateSessionWorld().run(origin, data);
  }

  async function createWorldWithLocalClone(): Promise<{ world: SessionWorld; finder: LocalRepoFinder; local: string }> {
    const origin = await temp.run();
    const data = await temp.run();
    const local = join(await temp.run(), "demo");
    const finder = new LocalRepoFinder([{ id: localRepoId, label: "demo", path: local }]);
    const world = await new CreateSessionWorld().run(origin, data, undefined, finder);
    await new CreateLocalClone().run(origin, local);
    return { world, finder, local };
  }

  it("starts a new session for a thread's first question", async function () {
    const world = await createWorld();

    const session = await world.planner.prepare(createRequest.run());

    assert.deepStrictEqual([session.sessionId, session.resume, session.isNew], [firstId, false, true]);
  });

  it("checks the PR head out for a new session", async function () {
    const world = await createWorld();

    const session = await world.planner.prepare(createRequest.run());

    assert.strictEqual(await readFile(join(session.cwd, "a.ts"), "utf8"), "export const a = 1;\n");
  });

  it("records a new session before the agent runs", async function () {
    const world = await createWorld();

    const session = await world.planner.prepare(createRequest.run());

    const record = await world.registry.find(session.sessionId);
    if (record === undefined || record.mode !== "checkout") {
      assert.fail("the session should be recorded as a checkout session");
    }
    assert.deepStrictEqual([record.repo, record.target, record.worktree], ["http://localhost:3000/spike/demo", { kind: "pr", pr: 1 }, session.cwd]);
  });

  it("records a new session as a checkout session", async function () {
    const world = await createWorld();

    const session = await world.planner.prepare(createRequest.run());

    const record = await world.registry.find(session.sessionId);
    if (record === undefined) {
      assert.fail("the session should be recorded");
    }
    assert.strictEqual(record.mode, "checkout");
  });

  it("records the model of a new session", async function () {
    const world = await createWorld();

    const session = await world.planner.prepare(createRequest.run({ model: "opus" }));

    const record = await world.registry.find(session.sessionId);
    if (record === undefined) {
      assert.fail("the session should be recorded");
    }
    assert.strictEqual(record.model, "opus");
  });

  it("shares the worktree between threads on the same commit", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());

    const second = await world.planner.prepare(createRequest.run());

    assert.deepStrictEqual([second.sessionId, second.cwd], [secondId, first.cwd]);
  });

  it("resumes a follow-up whose transcript exists", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    world.transcripts.ids.add(first.sessionId);

    const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId }));

    assert.deepStrictEqual([followUp.sessionId, followUp.resume, followUp.isNew], [first.sessionId, true, false]);
  });

  it("restarts a follow-up under the same id when its transcript is gone", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());

    const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId }));

    assert.deepStrictEqual([followUp.sessionId, followUp.resume], [first.sessionId, false]);
  });

  it("checks the commit out again when the worktree was removed", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    await world.worktrees.remove("http://localhost:3000/spike/demo", first.cwd);

    const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId }));

    assert.strictEqual(await world.worktrees.exists(followUp.cwd), true);
  });

  it("records the worktree checked out again for a follow-up", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    await world.worktrees.remove("http://localhost:3000/spike/demo", first.cwd);

    const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId }));

    const record = await world.registry.find(first.sessionId);
    if (record === undefined || record.mode !== "checkout") {
      assert.fail("the session should still be recorded as a checkout session");
    }

    assert.strictEqual(record.worktree, followUp.cwd);
  });

  it("records when a new session was asked", async function () {
    const world = await createWorld();

    const session = await world.planner.prepare(createRequest.run());

    const record = await world.registry.find(session.sessionId);
    if (record === undefined) {
      assert.fail("the session should be recorded");
    }

    assert.strictEqual(record.lastUsedAt, CreateSessionWorld.START.toISOString());
  });

  it("records when a follow-up was asked, so the session doesn't expire", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    world.clock.advance(60_000);

    await world.planner.prepare(createRequest.run({ sessionId: first.sessionId }));

    const record = await world.registry.find(first.sessionId);
    if (record === undefined) {
      assert.fail("the session should still be recorded");
    }

    assert.strictEqual(record.lastUsedAt, "2026-12-20T10:01:00.000Z");
  });

  it("deletes an expired session's worktree through the cleaner", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run());
    world.clock.advance(30 * 24 * 60 * 60 * 1000);
    const expiry = new SessionExpiry(world.registry, world.cleaner, world.clock, 30);

    await expiry.sweep();

    const left = [await world.registry.find(session.sessionId), await world.worktrees.exists(session.cwd)];
    assert.deepStrictEqual(left, [undefined, false]);
  });

  describe("commit pages and file views", function () {
    it("checks a commit page's commit out", async function () {
      const world = await createWorld();
      const unnamed = await new CreateOriginRepo().addUnnamedCommit(world.originDir);

      const session = await world.planner.prepare(createRequest.run({ target: createRequest.commitTarget(unnamed) }));

      assert.strictEqual(await readFile(join(session.cwd, "a.ts"), "utf8"), "export const a = 3;\n");
    });

    it("records a commit session's target and sha", async function () {
      const world = await createWorld();

      const session = await world.planner.prepare(createRequest.run({ target: createRequest.commitTarget(world.headSha) }));

      const record = await world.registry.find(session.sessionId);
      if (record === undefined || record.mode !== "checkout") {
        assert.fail("the session should be recorded as a checkout session");
      }
      assert.deepStrictEqual([record.target, record.sha], [{ kind: "commit", sha: world.headSha }, world.headSha]);
    });

    it("checks a file view's commit out, whatever its branch points at now", async function () {
      const world = await createWorld();
      const target = createRequest.fileTarget(world.headSha, "branch", "main");

      const session = await world.planner.prepare(createRequest.run({ target }));

      assert.strictEqual(await readFile(join(session.cwd, "a.ts"), "utf8"), "export const a = 1;\n");
    });

    it("records a file session by its branch", async function () {
      const world = await createWorld();
      const target = createRequest.fileTarget(world.headSha, "branch", "feat/x");

      const session = await world.planner.prepare(createRequest.run({ target }));

      const record = await world.registry.find(session.sessionId);
      if (record === undefined) {
        assert.fail("the session should be recorded");
      }
      assert.deepStrictEqual(record.target, { kind: "file", refKind: "branch", ref: "feat/x" });
    });

    it("shares the worktree between a PR and a commit page on the same commit", async function () {
      const world = await createWorld();
      const first = await world.planner.prepare(createRequest.run());

      const second = await world.planner.prepare(createRequest.run({ target: createRequest.commitTarget(world.headSha) }));

      assert.strictEqual(second.cwd, first.cwd);
    });

    it("continues a file view's session after its branch moved", async function () {
      const world = await createWorld();
      const first = await world.planner.prepare(createRequest.run({ target: createRequest.fileTarget(world.headSha) }));
      world.transcripts.ids.add(first.sessionId);
      const moved = createRequest.fileTarget("e".repeat(40));

      const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId, target: moved }));

      assert.deepStrictEqual([followUp.cwd, followUp.resume], [first.cwd, true]);
    });

    it("names the commit a new session reads", async function () {
      const world = await createWorld();

      const session = await world.planner.prepare(createRequest.run({ target: createRequest.fileTarget(world.headSha) }));

      assert.strictEqual(session.sha, world.headSha);
    });

    it("names the commit the session started on, not the page's, after its branch moved", async function () {
      const world = await createWorld();
      const first = await world.planner.prepare(createRequest.run({ target: createRequest.fileTarget(world.headSha) }));
      world.transcripts.ids.add(first.sessionId);
      const moved = createRequest.fileTarget("e".repeat(40));

      const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId, target: moved }));

      assert.strictEqual(followUp.sha, world.headSha);
    });

    it("checks a commit session's commit out again when the worktree was removed", async function () {
      const world = await createWorld();
      const unnamed = await new CreateOriginRepo().addUnnamedCommit(world.originDir);
      const target = createRequest.commitTarget(unnamed);
      const first = await world.planner.prepare(createRequest.run({ target }));
      await world.worktrees.remove("http://localhost:3000/spike/demo", first.cwd);
      await world.repos.remove("http://localhost:3000/spike/demo");

      const followUp = await world.planner.prepare(createRequest.run({ sessionId: first.sessionId, target }));

      assert.strictEqual(await readFile(join(followUp.cwd, "a.ts"), "utf8"), "export const a = 3;\n");
    });

    it("reports a commit Forgejo doesn't have as something the reviewer can fix", async function () {
      const world = await createWorld();

      const prepared = world.planner.prepare(createRequest.run({ target: createRequest.commitTarget("f".repeat(40)) }));

      await assert.rejects(prepared, SessionUnavailableError);
    });
  });

  it("sets up a known session id again when the backend has no record of it", async function () {
    const world = await createWorld();
    const knownId = "33333333-3333-4333-8333-333333333333";

    const session = await world.planner.prepare(createRequest.run({ sessionId: knownId }));

    const record = await world.registry.find(knownId);
    assert.deepStrictEqual([session.sessionId, session.isNew, record !== undefined], [knownId, false, true]);
  });

  it("borrows objects from the local clone the request names", async function () {
    const { world } = await createWorldWithLocalClone();

    await world.planner.prepare(createRequest.run({ localRepoId }));

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await git.run(["-C", bare, "rev-parse", "--is-shallow-repository"]), "false");
  });

  it("fetches from Forgejo alone when the local clone id doesn't resolve", async function () {
    const { world } = await createWorldWithLocalClone();

    await world.planner.prepare(createRequest.run({ localRepoId: "f".repeat(32) }));

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await git.run(["-C", bare, "rev-parse", "--is-shallow-repository"]), "true");
  });

  it("doesn't look for local clones without a local clone id", async function () {
    const { world, finder } = await createWorldWithLocalClone();

    await world.planner.prepare(createRequest.run());

    assert.deepStrictEqual(finder.repos, []);
  });

  it("leaves the local clone unchanged through a session and its resolve", async function () {
    const { world, local } = await createWorldWithLocalClone();
    const snapshot = new CreateRepoSnapshot();
    const before = await snapshot.run(local);

    const session = await world.planner.prepare(createRequest.run({ localRepoId }));
    await world.cleaner.clean(session.sessionId);

    assert.strictEqual(await snapshot.run(local), before);
  });

  it("doesn't reuse a session of another PR", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    world.transcripts.ids.add(first.sessionId);

    await assert.rejects(world.planner.prepare(createRequest.run({ sessionId: first.sessionId, target: createRequest.prTarget(2) })), /git fetch failed/);
  });

  it("records that a new session's repository clone is kept", async function () {
    const world = await createWorld();

    await world.planner.prepare(createRequest.run({ keepRepoCache: true }));

    const record = await world.repoIndex.find("http://localhost:3000/spike/demo");
    assert.deepStrictEqual(record, { repo: "http://localhost:3000/spike/demo", keep: true, lastUsedAt: CreateSessionWorld.START.toISOString() });
  });

  it("records a repository clone as not kept without a choice", async function () {
    const world = await createWorld();

    await world.planner.prepare(createRequest.run());

    const record = await world.repoIndex.find("http://localhost:3000/spike/demo");
    assert.deepStrictEqual(record, { repo: "http://localhost:3000/spike/demo", keep: false, lastUsedAt: CreateSessionWorld.START.toISOString() });
  });

  it("records the repository before fetching, so a failed fetch leaves something to clean up", async function () {
    const world = await createWorld();

    await assert.rejects(world.planner.prepare(createRequest.run({ target: createRequest.prTarget(2) })), /git fetch failed/);

    assert.notStrictEqual(await world.repoIndex.find("http://localhost:3000/spike/demo"), undefined);
  });

  it("leaves the record alone on a follow-up", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run({ keepRepoCache: true }));
    world.clock.advance(60_000);

    await world.planner.prepare(createRequest.run({ sessionId: first.sessionId }));

    const record = await world.repoIndex.find("http://localhost:3000/spike/demo");
    assert.deepStrictEqual(record, { repo: "http://localhost:3000/spike/demo", keep: true, lastUsedAt: CreateSessionWorld.START.toISOString() });
  });
});
