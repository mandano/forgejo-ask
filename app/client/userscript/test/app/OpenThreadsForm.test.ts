import assert from "node:assert";
import { describe, it } from "node:test";
import OpenThreadsForm from "../../src/app/OpenThreadsForm";
import CreateOpenThreadsList from "../threads/CreateOpenThreadsList";
import CreateThread from "../threads/CreateThread";
import CreateOpenThreadsViewFactory from "../ui/CreateOpenThreadsViewFactory";

describe("OpenThreadsForm", function () {
  const createThread = new CreateThread();

  function create(): ReturnType<CreateOpenThreadsList["run"]> & { form: OpenThreadsForm } {
    const setup = new CreateOpenThreadsList().run();
    const views = new CreateOpenThreadsViewFactory().run();
    const form = new OpenThreadsForm(setup.list, views);
    return { ...setup, form };
  }

  it("shows the stored threads", function () {
    const { form, store } = create();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());

    assert.strictEqual(form.view().count, 1);
  });

  it("resolves a thread", function () {
    const { form, store } = create();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());

    form.resolve(CreateOpenThreadsList.PR_KEY);

    assert.strictEqual(form.view().count, 0);
  });

  it("clears every thread", function () {
    const { form, store } = create();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());
    store.save(CreateOpenThreadsList.COMMIT_KEY, createThread.run());

    const keys = form.clearAll();

    assert.deepStrictEqual([keys.length, form.view().count], [2, 0]);
  });
});
