import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RepoCacheClearNote from "../../src/settings/RepoCacheClearNote";
import FieldHelpBuilder from "../../src/ui/FieldHelpBuilder";
import SettingsModal from "../../src/ui/SettingsModal";
import SettingsModalBuilder from "../../src/ui/SettingsModalBuilder";
import CreateCapabilities from "../app/CreateCapabilities";
import CreateSettingsForm from "../settings/CreateSettingsForm";
import CreateSitesSection from "./CreateSitesSection";
import DispatchChange from "./DispatchChange";
import DispatchClick from "./DispatchClick";
import ModalHost from "./ModalHost";

type ModalSetup = ReturnType<CreateSettingsForm["run"]> & {
  document: Document;
  modal: SettingsModal;
};

describe("SettingsModal", function () {
  const capabilities = new CreateCapabilities();
  const KEEP = "Keep the fetched code after resolving";
  const PAGE_BUTTON = "Show the \"Ask about PR\" button";
  const FILE_BUTTONS = "Show the \"Ask about file\" buttons";
  const AT_END = "Put the Ask button at the right end of the line";

  function setup(): ModalSetup {
    const { document } = parseHTML("<html><body></body></html>");
    const forms = new CreateSettingsForm().run();
    const builder = new SettingsModalBuilder(document, new FieldHelpBuilder(document), new CreateSitesSection().run(document));
    const modal = new SettingsModal(document, new ModalHost(document), builder, forms.form, new AskModeGuard());
    return { ...forms, document, modal };
  }

  async function settle(): Promise<void> {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }

  function popup(document: Document): Element {
    const host = document.querySelector(".test-modal-host");
    if (host === null) {
      throw new Error("the popup should be open");
    }
    return host;
  }

  /** The popup's inputs in order: backend URL, then secret. */
  function field(document: Document, index: number): HTMLInputElement {
    const input = popup(document).querySelectorAll("input")[index];
    if (input === undefined) {
      throw new Error(`the popup should have input ${index}`);
    }
    return input;
  }

  /** The popup's pickers in order: default mode, default model, repository mode, repository model, local clone. */
  function picker(document: Document, index: number): HTMLSelectElement {
    const select = popup(document).querySelectorAll("select")[index];
    if (select === undefined) {
      throw new Error(`the popup should have picker ${index}`);
    }
    return select;
  }

  function dispatch(document: Document, type: string, key = ""): void {
    const form = popup(document).querySelector("form");
    const view = document.defaultView;
    if (form === null || view === null) {
      throw new Error("the popup should have a form");
    }
    // linkedom has no KeyboardEvent, so the key is set on a plain event.
    const event = Object.assign(new view.Event(type, { cancelable: true }), { key });
    form.dispatchEvent(event);
  }

  function button(document: Document, text: string): HTMLButtonElement {
    for (const candidate of popup(document).querySelectorAll("button")) {
      if (candidate.textContent === text) {
        return candidate;
      }
    }
    throw new Error(`the popup should have a "${text}" button`);
  }

  it("is not in the page before it opens", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelector(".test-modal-host"), null);
  });

  it("opens in the page", async function () {
    const { document, modal } = setup();

    modal.onOpenSettings();
    await settle();

    assert.deepStrictEqual([modal.isOpen, document.querySelectorAll("body > .test-modal-host").length], [true, 1]);
  });

  it("opens only once when asked twice", async function () {
    const { document, modal } = setup();

    modal.onOpenSettings();
    modal.onOpenSettings();
    await settle();

    assert.strictEqual(document.querySelectorAll(".test-modal-host").length, 1);
  });

  it("never fills in the secret", async function () {
    const { document, modal } = setup();

    modal.onOpenSettings();
    await settle();

    assert.strictEqual(field(document, 1).value, "");
  });

  it("saves and closes", async function () {
    const { document, modal, settings } = setup();
    modal.onOpenSettings();
    await settle();
    field(document, 0).value = "http://127.0.0.1:9000";

    dispatch(document, "submit");

    assert.deepStrictEqual([settings.load().backendUrl, modal.isOpen, document.body.children.length], ["http://127.0.0.1:9000", false, 0]);
  });

  it("saves the picked modes", async function () {
    const { document, modal, settings, repoSettings } = setup();
    modal.onOpenSettings();
    await settle();
    new DispatchChange().run(picker(document, 0), "diff");
    new DispatchChange().run(picker(document, 2), "checkout");

    dispatch(document, "submit");

    assert.deepStrictEqual([settings.load().defaultMode, repoSettings.load().mode], ["diff", "checkout"]);
  });

  it("saves the picked models", async function () {
    const { document, modal, client, settings, repoSettings } = setup();
    client.reply = capabilities.withModels();
    modal.onOpenSettings();
    await settle();
    new DispatchChange().run(picker(document, 1), "opus");
    new DispatchChange().run(picker(document, 3), "local");

    dispatch(document, "submit");

    assert.deepStrictEqual([settings.load().defaultModel, repoSettings.load().model], ["opus", "local"]);
  });

  it("saves no model when the unset choice is picked", async function () {
    const { document, modal, client, settings } = setup();
    client.reply = capabilities.withModels();
    settings.save({ ...settings.load(), defaultModel: "local" });
    modal.onOpenSettings();
    await settle();
    new DispatchChange().run(picker(document, 1), "");

    dispatch(document, "submit");

    assert.strictEqual(settings.load().defaultModel, undefined);
  });

  it("saves the picked local clone", async function () {
    const { document, modal, client, repoSettings } = setup();
    const a = capabilities.clone(CreateCapabilities.CLONE_A);
    const b = capabilities.clone(CreateCapabilities.CLONE_B);
    client.reply = capabilities.run({ localRepos: [a, b] });
    modal.onOpenSettings();
    await settle();
    new DispatchChange().run(picker(document, 4), b.id);

    dispatch(document, "submit");

    assert.strictEqual(repoSettings.load().localRepoId, b.id);
  });

  it("shows an error and stays open for an invalid URL", async function () {
    const { document, modal } = setup();
    modal.onOpenSettings();
    await settle();
    field(document, 0).value = "ftp://example.org";

    dispatch(document, "submit");

    const error = popup(document).querySelector("div.error");
    if (error === null) {
      assert.fail("the popup should show an error");
    }
    assert.deepStrictEqual(
      [modal.isOpen, error.textContent, error.hasAttribute("hidden")],
      [true, "The backend URL must start with http:// or https://.", false],
    );
  });

  it("closes on cancel without saving", async function () {
    const { document, modal, settings } = setup();
    modal.onOpenSettings();
    await settle();
    field(document, 0).value = "http://127.0.0.1:9000";

    new DispatchClick().run(button(document, "Cancel"));

    assert.deepStrictEqual([modal.isOpen, settings.load().backendUrl], [false, "http://127.0.0.1:8787"]);
  });

  it("closes on the close button without saving", async function () {
    const { document, modal, settings } = setup();
    modal.onOpenSettings();
    await settle();
    field(document, 0).value = "http://127.0.0.1:9000";
    const close = popup(document).querySelector("button[aria-label='Close']");
    if (close === null) {
      assert.fail("the popup should have a close button");
    }

    new DispatchClick().run(close);

    assert.deepStrictEqual([modal.isOpen, settings.load().backendUrl], [false, "http://127.0.0.1:8787"]);
  });

  it("closes on Escape", async function () {
    const { document, modal } = setup();
    modal.onOpenSettings();
    await settle();

    dispatch(document, "keydown", "Escape");

    assert.deepStrictEqual([modal.isOpen, document.body.children.length], [false, 0]);
  });

  it("forgets the repository and closes", async function () {
    const { document, modal, repoSettings } = setup();
    repoSettings.save({ mode: "diff" });
    modal.onOpenSettings();
    await settle();

    new DispatchClick().run(button(document, "Forget settings for this repository"));

    assert.deepStrictEqual([repoSettings.load(), modal.isOpen], [{}, false]);
  });

  it("shows no keep option when the backend can't keep clones", async function () {
    const { document, modal } = setup();
    modal.onOpenSettings();
    await settle();

    const shown = findCheckbox(document, KEEP) !== undefined;

    assert.strictEqual(shown, false);
  });

  it("saves the ticked page button", async function () {
    const { document, modal, settings } = setup();
    modal.onOpenSettings();
    await settle();
    checkbox(document, PAGE_BUTTON).checked = true;

    dispatch(document, "submit");

    assert.strictEqual(settings.load().showPageButton, true);
  });

  it("saves the ticked file buttons", async function () {
    const { document, modal, settings } = setup();
    modal.onOpenSettings();
    await settle();
    checkbox(document, FILE_BUTTONS).checked = true;

    dispatch(document, "submit");

    assert.strictEqual(settings.load().showFileButtons, true);
  });

  it("saves the ticked side of the line buttons", async function () {
    const { document, modal, settings } = setup();
    modal.onOpenSettings();
    await settle();
    checkbox(document, AT_END).checked = true;

    dispatch(document, "submit");

    assert.strictEqual(settings.load().lineButtonsAtEnd, true);
  });

  it("saves unticked buttons as off", async function () {
    const { document, modal, settings } = setup();
    settings.save({ ...settings.load(), showPageButton: true, showFileButtons: true });
    modal.onOpenSettings();
    await settle();
    checkbox(document, PAGE_BUTTON).checked = false;
    checkbox(document, FILE_BUTTONS).checked = false;

    dispatch(document, "submit");

    const saved = settings.load();
    assert.deepStrictEqual([saved.showPageButton, saved.showFileButtons], [undefined, undefined]);
  });

  it("saves the ticked keep option", async function () {
    const { document, modal, client, repoSettings } = setup();
    client.reply = capabilities.run({ repoCacheDays: 14 });
    modal.onOpenSettings();
    await settle();
    checkbox(document).checked = true;

    dispatch(document, "submit");

    assert.strictEqual(repoSettings.load().keepRepoCache, true);
  });

  it("clears the cached code on request and stays open", async function () {
    const { document, modal, client, cache } = setup();
    client.reply = capabilities.run({ repoCacheDays: 14 });
    modal.onOpenSettings();
    await settle();

    new DispatchClick().run(button(document, "Clear cached code"));
    await settle();

    assert.deepStrictEqual([cache.cleared, modal.isOpen], [["spike/demo"], true]);
  });

  it("shows what clearing did", async function () {
    const { document, modal, client } = setup();
    client.reply = capabilities.run({ repoCacheDays: 14 });
    modal.onOpenSettings();
    await settle();

    new DispatchClick().run(button(document, "Clear cached code"));
    await settle();

    const status = popup(document).querySelector("[role=status]");
    assert.strictEqual(status?.textContent ?? "", RepoCacheClearNote.DELETED);
  });

  function findCheckbox(document: Document, caption: string): HTMLInputElement | undefined {
    for (const input of popup(document).querySelectorAll("input")) {
      if (input.type === "checkbox" && input.parentElement?.textContent === caption) {
        return input;
      }
    }
    return undefined;
  }

  function checkbox(document: Document, caption = KEEP): HTMLInputElement {
    const input = findCheckbox(document, caption);
    if (input === undefined) {
      throw new Error(`the popup should have the "${caption}" checkbox`);
    }
    return input;
  }
});
