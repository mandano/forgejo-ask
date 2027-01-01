import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import AskTargetLabel from "../../src/ui/AskTargetLabel";
import PageProfiles from "../../src/ui/PageProfiles";
import ThreadBadge from "../../src/ui/ThreadBadge";
import ThreadIndicators from "../../src/ui/ThreadIndicators";
import PageAskButton from "../../src/ui/PageAskButton";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateThread from "../threads/CreateThread";
import CreateThreadRepository from "../threads/CreateThreadRepository";

describe("ThreadIndicators", function () {
  const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 1 } };

  function setup(): { document: Document; indicators: ThreadIndicators; repository: ReturnType<CreateThreadRepository["run"]> } {
    const document = new CreateDiffPage().run();
    const repository = new CreateThreadRepository().run();
    const buttons = new AskButtons(document, new DiffRowReader(), ButtonLayouts.DIFF, new AskTargetMatcher(), repository);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    buttons.decorate(root);
    const prButton = new PageAskButton(document, repository, PageProfiles.PR);
    prButton.install(root);
    const badge = new ThreadBadge(document, new AskTargetLabel(PageProfiles.PR));
    const indicators = new ThreadIndicators(buttons, prButton, badge, repository);
    return { document, indicators, repository };
  }

  it("marks the PR button for a new PR thread", function () {
    const { document, indicators, repository } = setup();
    repository.save({}, new CreateThread().run({ filePath: undefined, line: undefined }));

    indicators.refresh();

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-pr-button.forgejo-ask-has-thread").length, 1);
  });

  it("has no anchor for a PR thread", function () {
    const { indicators } = setup();

    const anchor = indicators.anchorFor({});

    assert.strictEqual(anchor === undefined, true);
  });

  it("marks a new thread's button", function () {
    const { document, indicators, repository } = setup();
    repository.save(target, new CreateThread().run({ ...target }));

    indicators.refresh();

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-has-thread").length, 1);
  });

  it("counts the threads in the badge", function () {
    const { document, indicators, repository } = setup();
    repository.save(target, new CreateThread().run({ ...target }));

    indicators.refresh();

    assert.strictEqual(document.querySelector(".forgejo-ask-badge-toggle")?.textContent, "Ask: 1 open thread");
  });

  it("finds the anchor of a target on the page", function () {
    const { indicators } = setup();

    const anchor = indicators.anchorFor(target);

    assert.ok(anchor !== undefined && anchor.closest("tr[data-line-type=same]") !== null);
  });
});
