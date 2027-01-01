import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import FieldHelpBuilder from "../../src/ui/FieldHelpBuilder";
import SettingsHelp from "../../src/ui/SettingsHelp";
import SettingsModalBuilder from "../../src/ui/SettingsModalBuilder";
import type SettingsModalElementsDto from "../../src/ui/SettingsModalElementsDto";
import type SettingsViewDto from "../../src/settings/SettingsViewDto";
import CreateSettingsView from "./CreateSettingsView";
import CreateSitesSection from "./CreateSitesSection";
import ModalHost from "./ModalHost";

describe("SettingsModalBuilder", function () {
  const views = new CreateSettingsView();
  const a = { id: "a".repeat(32), label: "projects/a" };
  const b = { id: "b".repeat(32), label: "projects/b" };

  function build(view: SettingsViewDto): SettingsModalElementsDto {
    const { document } = parseHTML("<html><body></body></html>");
    const mount = new ModalHost(document).create();
    const builder = new SettingsModalBuilder(document, new FieldHelpBuilder(document), new CreateSitesSection().run(document));
    return builder.build(mount, view);
  }

  function describedBy(form: HTMLFormElement, control: HTMLElement): string {
    const id = control.getAttribute("aria-describedby") ?? "missing";
    const hint = form.querySelector(`#${id}`);
    return hint === null ? "" : hint.textContent;
  }

  it("explains the URL field", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.backendUrl), SettingsHelp.BACKEND_URL.hint);
  });

  it("explains the secret field", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.secret), SettingsHelp.SECRET.hint);
  });

  it("explains the default mode field", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.defaultMode), SettingsHelp.DEFAULT_MODE.hint);
  });

  it("explains the repository's mode field", function () {
    const elements = build(views.run({ repo: views.repo() }));

    if (elements.repoMode === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(describedBy(elements.form, elements.repoMode), SettingsHelp.REPO_MODE.hint);
  });

  it("explains the default model field", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.defaultModel), SettingsHelp.DEFAULT_MODEL.hint);
  });

  it("explains the repository's model field", function () {
    const elements = build(views.run({ repo: views.repo() }));

    if (elements.repoModel === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(describedBy(elements.form, elements.repoModel), SettingsHelp.REPO_MODEL.hint);
  });

  it("offers the unset choice and every model", function () {
    const elements = build(views.run());

    const texts = Array.from(elements.defaultModel.options, (option) => option.textContent);
    assert.deepStrictEqual(texts, [
      "Opus (Anthropic API, default)",
      "Opus (Anthropic API)",
      "Qwen (local, nothing leaves this machine), not for checkout",
    ]);
  });

  it("selects the saved default model", function () {
    const elements = build(views.run({ defaultModel: "local" }));

    assert.strictEqual(elements.defaultModel.value, "local");
  });

  it("selects the repository's saved model", function () {
    const repo = views.repo({ model: "opus" });
    const elements = build(views.run({ repo }));

    if (elements.repoModel === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(elements.repoModel.value, "opus");
  });

  it("names the repository's fallback model in its unset choice", function () {
    const elements = build(views.run({ repo: views.repo() }));

    if (elements.repoModel === undefined) {
      assert.fail("the repository part should be shown");
    }
    const first = elements.repoModel.options[0];
    assert.strictEqual(first === undefined ? "" : first.textContent, "same as above (Opus, Anthropic API)");
  });

  it("explains the clone picker", function () {
    const repo = views.repo({ localRepos: [a, b], localRepoId: b.id });
    const elements = build(views.run({ repo }));

    if (elements.localRepo === undefined) {
      assert.fail("a picker should be offered");
    }
    assert.strictEqual(describedBy(elements.form, elements.localRepo), SettingsHelp.LOCAL_REPO.hint);
  });

  it("explains the forget button", function () {
    const elements = build(views.run({ repo: views.repo() }));

    if (elements.forget === undefined) {
      assert.fail("the forget button should be shown");
    }
    assert.strictEqual(describedBy(elements.form, elements.forget), SettingsHelp.FORGET.hint);
  });

  it("fills in the URL", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.backendUrl.value, "http://127.0.0.1:8787");
  });

  it("leaves the secret field empty and says one is set", function () {
    const elements = build(views.run());

    assert.deepStrictEqual([elements.secret.value, elements.secret.type, elements.secret.placeholder], ["", "password", "Set. Leave empty to keep it."]);
  });

  it("selects the saved default mode", function () {
    const elements = build(views.run({ defaultMode: "diff" }));

    assert.strictEqual(elements.defaultMode.value, "diff");
  });

  it("selects nothing for a default mode that isn't set", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.defaultMode.value, "");
  });

  it("names the unset default mode as the view says", function () {
    const elements = build(views.run({ unsetModeLabel: "only the diff (default)" }));
    const unset = elements.defaultMode.querySelector("option");

    if (unset === null) {
      assert.fail("the unset option should be shown");
    }
    assert.deepStrictEqual([unset.value, unset.textContent], ["", "only the diff (default)"]);
  });

  it("names the repository's unset mode as the view says", function () {
    const repo = views.repo({ unsetModeLabel: "same as above (only the diff)" });
    const elements = build(views.run({ repo }));

    const unset = elements.repoMode?.querySelector("option");

    if (unset === undefined || unset === null) {
      assert.fail("the unset option should be shown");
    }
    assert.deepStrictEqual([unset.value, unset.textContent], ["", "same as above (only the diff)"]);
  });

  it("selects the repository's mode", function () {
    const repo = views.repo({ mode: "checkout" });
    const elements = build(views.run({ repo }));

    if (elements.repoMode === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(elements.repoMode.value, "checkout");
  });

  it("has no repository part outside a pull request", function () {
    const elements = build(views.run({ repo: undefined }));

    assert.deepStrictEqual([elements.repoMode === undefined, elements.forget === undefined], [true, true]);
  });

  it("offers no clone picker for a single clone", function () {
    const repo = views.repo({ localRepos: [a], localRepoId: a.id });
    const elements = build(views.run({ repo }));

    assert.strictEqual(elements.localRepo, undefined);
  });

  it("offers a clone picker for several clones", function () {
    const repo = views.repo({ localRepos: [a, b], localRepoId: b.id });
    const elements = build(views.run({ repo }));

    if (elements.localRepo === undefined) {
      assert.fail("a picker should be offered");
    }
    assert.deepStrictEqual([elements.localRepo.options.length, elements.localRepo.value], [3, b.id]);
  });

  it("shows the clone note as text", function () {
    const repo = views.repo({ localRepoNote: "<b>bold</b>" });
    const elements = build(views.run({ repo }));

    assert.deepStrictEqual([elements.form.querySelector("b"), elements.form.textContent.includes("<b>bold</b>")], [null, true]);
  });

  it("leaves the page button unticked by default", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.showPageButton.checked, false);
  });

  it("leaves the file buttons unticked by default", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.showFileButtons.checked, false);
  });

  it("ticks the page button when it is shown", function () {
    const elements = build(views.run({ showPageButton: true }));

    assert.strictEqual(elements.showPageButton.checked, true);
  });

  it("ticks the file buttons when they are shown", function () {
    const elements = build(views.run({ showFileButtons: true }));

    assert.strictEqual(elements.showFileButtons.checked, true);
  });

  it("leaves the line buttons' side unticked by default", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.lineButtonsAtEnd.checked, false);
  });

  it("ticks the line buttons' side when they are at the end", function () {
    const elements = build(views.run({ lineButtonsAtEnd: true }));

    assert.strictEqual(elements.lineButtonsAtEnd.checked, true);
  });

  it("explains the line buttons' side", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.lineButtonsAtEnd), SettingsHelp.LINE_BUTTONS_AT_END.hint);
  });

  it("offers the button options outside a pull request too", function () {
    const elements = build(views.run({ repo: undefined }));

    assert.deepStrictEqual([elements.form.contains(elements.showPageButton), elements.form.contains(elements.showFileButtons)], [true, true]);
  });

  it("explains the page button option", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.showPageButton), SettingsHelp.PAGE_BUTTON.hint);
  });

  it("explains the file buttons option", function () {
    const elements = build(views.run());

    assert.strictEqual(describedBy(elements.form, elements.showFileButtons), SettingsHelp.FILE_BUTTONS.hint);
  });

  it("offers no keep option when the backend can't keep clones", function () {
    const elements = build(views.run({ repo: views.repo() }));

    assert.deepStrictEqual([elements.keepRepoCache === undefined, elements.clearRepoCache === undefined], [true, true]);
  });

  it("ticks the keep option when the clone is kept", function () {
    const repo = views.repo({ keepRepoCache: true, repoCacheNote: "14 days" });
    const elements = build(views.run({ repo }));

    if (elements.keepRepoCache === undefined) {
      assert.fail("the keep option should be shown");
    }
    assert.strictEqual(elements.keepRepoCache.checked, true);
  });

  it("explains the keep option", function () {
    const repo = views.repo({ repoCacheNote: "14 days" });
    const elements = build(views.run({ repo }));

    if (elements.keepRepoCache === undefined) {
      assert.fail("the keep option should be shown");
    }
    assert.strictEqual(describedBy(elements.form, elements.keepRepoCache), SettingsHelp.KEEP_REPO_CACHE.hint);
  });

  it("says how long a kept clone lasts", function () {
    const repo = views.repo({ repoCacheNote: "A kept clone is deleted 14 days after its last use." });
    const elements = build(views.run({ repo }));

    assert.strictEqual(elements.form.textContent.includes("A kept clone is deleted 14 days after its last use."), true);
  });

  it("explains the clear button", function () {
    const repo = views.repo({ repoCacheNote: "14 days" });
    const elements = build(views.run({ repo }));

    if (elements.clearRepoCache === undefined) {
      assert.fail("the clear button should be shown");
    }
    assert.strictEqual(describedBy(elements.form, elements.clearRepoCache), SettingsHelp.CLEAR_REPO_CACHE.hint);
  });

  it("starts with an empty clear status", function () {
    const repo = views.repo({ repoCacheNote: "14 days" });
    const elements = build(views.run({ repo }));

    if (elements.repoCacheStatus === undefined) {
      assert.fail("the clear status should be shown");
    }
    assert.strictEqual(elements.repoCacheStatus.textContent, "");
  });

  it("names the close button for screen readers", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.close.getAttribute("aria-label"), "Close");
  });

  it("keeps the close button from submitting the form", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.close.type, "button");
  });

  it("puts the close button next to the heading", function () {
    const elements = build(views.run());

    const header = elements.close.parentElement;
    if (header === null) {
      assert.fail("the close button should be in the heading row");
    }
    assert.deepStrictEqual([header.className, header.querySelector("h2") === null], ["header", false]);
  });

  it("hides the error at first", function () {
    const elements = build(views.run());

    assert.strictEqual(elements.error.hidden, true);
  });
});
