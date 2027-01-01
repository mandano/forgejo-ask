import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import AskPanel from "../../src/ui/AskPanel";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";
import type PanelElementsDto from "../../src/ui/PanelElementsDto";
import PanelHeight from "../../src/ui/PanelHeight";
import PanelMinimizer from "../../src/ui/PanelMinimizer";
import PanelPlacer from "../../src/ui/PanelPlacer";
import PanelPosition from "../../src/ui/PanelPosition";
import RequestDetails from "../../src/ui/RequestDetails";
import RequestFormatter from "../../src/ui/RequestFormatter";
import ToolCallLabel from "../../src/ui/ToolCallLabel";
import ToolCallList from "../../src/ui/ToolCallList";
import TurnRenderer from "../../src/ui/TurnRenderer";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateMarkdownRenderer from "./CreateMarkdownRenderer";
import DispatchChange from "./DispatchChange";
import DispatchClick from "./DispatchClick";
import PanelListener from "./PanelListener";
import PromoteListener from "./PromoteListener";
import CreatePanelView from "./CreatePanelView";
import SettingsListener from "./SettingsListener";
import StubBoundingBox from "./StubBoundingBox";

describe("AskPanel", function () {
  const views = new CreatePanelView();
  const picker = {
    options: [
      { mode: "diff" as const, label: "only the diff" },
      { mode: "checkout" as const, label: "checkout" },
    ],
    selected: "checkout" as const,
    label: "checkout",
  };
  const modelPicker = {
    options: [
      { id: "opus", label: "Opus (Anthropic API)" },
      { id: "local", label: "Qwen (local, nothing leaves this machine)" },
    ],
    selected: "local",
    label: "Qwen (local, nothing leaves this machine)",
  };

  function setup(): { document: Document; elements: PanelElementsDto; panel: AskPanel; listener: PanelListener } {
    const document = new CreateDiffPage().run();
    const icons = new OcticonBuilder(document);
    const elements = new PanelBuilder(document, icons).build();
    const turns = new TurnRenderer(document, new CreateMarkdownRenderer().run(document), new ToolCallList(document, new ToolCallLabel()), new RequestDetails(document, new RequestFormatter()));
    const placer = new PanelPlacer(elements.root, elements.flip, new PanelPosition(), new CommentRowFinder(), new PanelHeight(elements.root, new PanelPosition()));
    const panel = new AskPanel(document, elements, placer, new AskModeGuard(), turns, new PanelMinimizer(elements));
    const listener = new PanelListener();
    panel.listen(listener);
    return { document, elements, panel, listener };
  }

  it("attaches to the body, outside the diff", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelector("body > .forgejo-ask-panel #diff-file-boxes"), null);
    assert.ok(document.querySelector("body > .forgejo-ask-panel") !== null);
  });

  it("starts hidden", function () {
    const { elements } = setup();

    assert.strictEqual(elements.root.hidden, true);
  });

  it("renders turns as text, not markup", function () {
    const { elements, panel } = setup();

    const view = views.run({ turns: [{ role: "assistant", text: "<img src=x onerror=alert(1)>" }] });
    panel.render(view);

    assert.strictEqual(elements.log.querySelector("img"), null);
    assert.strictEqual(elements.log.textContent, "<img src=x onerror=alert(1)>");
  });

  it("renders an answer's Markdown", function () {
    const { elements, panel } = setup();

    const view = views.run({ turns: [{ role: "assistant", text: "Use `x`." }] });
    panel.render(view);

    assert.strictEqual(elements.log.querySelector(".forgejo-ask-assistant code") === null, false);
  });

  it("clears the answers and questions", function () {
    const { elements, panel } = setup();
    const view = views.run({ turns: [{ role: "user", text: "Why?" }, { role: "assistant", text: "Because." }] });
    panel.render(view);

    panel.clear();

    assert.deepStrictEqual([elements.log.childNodes.length, elements.log.textContent], [0, ""]);
  });

  it("clears the title", function () {
    const { elements, panel } = setup();
    const view = views.run({ title: "src/a.ts · line 3" });
    panel.render(view);

    panel.clear();

    assert.strictEqual(elements.title.textContent, "");
  });

  it("clears and hides the status", function () {
    const { elements, panel } = setup();
    const view = views.run({ status: "Thinking…" });
    panel.render(view);

    panel.clear();

    assert.deepStrictEqual([elements.status.textContent, elements.status.hidden], ["", true]);
  });

  it("clears an unsent draft", function () {
    const { elements, panel } = setup();
    panel.setInput("half a question");

    panel.clear();

    assert.strictEqual(elements.input.value, "");
  });

  it("disables sending while busy", function () {
    const { elements, panel } = setup();

    const view = views.run({ busy: true });
    panel.render(view);

    assert.strictEqual(elements.send.disabled, true);
  });

  it("shows the status only when set", function () {
    const { elements, panel } = setup();

    const view = views.run({ status: "failed" });
    panel.render(view);

    assert.deepStrictEqual([elements.status.hidden, elements.status.textContent], [false, "failed"]);
  });

  it("sends the trimmed question and clears the input", function () {
    const { elements, listener } = setup();
    elements.input.value = "  Why?  ";

    new DispatchClick().run(elements.send);

    assert.deepStrictEqual([listener.sent, elements.input.value], [["Why?"], ""]);
  });

  it("does not send an empty question", function () {
    const { elements, listener } = setup();
    elements.input.value = "   ";

    new DispatchClick().run(elements.send);

    assert.deepStrictEqual(listener.sent, []);
  });

  it("forwards resolve", function () {
    const { elements, listener } = setup();

    new DispatchClick().run(elements.resolve);

    assert.strictEqual(listener.resolves, 1);
  });

  it("hides promote when the view can't promote", function () {
    const { elements, panel } = setup();

    const view = views.run();
    panel.render(view);

    assert.strictEqual(elements.promote.hidden, true);
  });

  it("shows promote when the view can promote", function () {
    const { elements, panel } = setup();

    const view = views.run({ canPromote: true });
    panel.render(view);

    assert.strictEqual(elements.promote.hidden, false);
  });

  it("forwards promote", function () {
    const { elements, panel } = setup();
    const promoter = new PromoteListener();
    panel.listenPromote(promoter);

    new DispatchClick().run(elements.promote);

    assert.strictEqual(promoter.promotes, 1);
  });

  it("shows a mode picker with the selected mode", function () {
    const { elements, panel } = setup();
    const view = views.run({ mode: picker });

    panel.render(view);

    assert.deepStrictEqual([elements.modeSelect.hidden, elements.modeLabel.hidden, elements.modeSelect.value], [false, true, "checkout"]);
  });

  it("shows only a label when there is nothing to pick", function () {
    const { elements, panel } = setup();
    const view = views.run({ mode: { options: [], selected: "diff", label: "only the diff" } });

    panel.render(view);

    assert.deepStrictEqual([elements.modeSelect.hidden, elements.modeLabel.hidden, elements.modeLabel.textContent], [true, false, "only the diff"]);
  });

  it("forwards a picked mode", function () {
    const { elements, panel, listener } = setup();
    const view = views.run({ mode: picker });
    panel.render(view);

    new DispatchChange().run(elements.modeSelect, "diff");

    assert.deepStrictEqual(listener.modes, ["diff"]);
  });

  it("shows a model picker with the selected model", function () {
    const { elements, panel } = setup();
    const view = views.run({ model: modelPicker });

    panel.render(view);

    assert.deepStrictEqual([elements.modelSelect.hidden, elements.modelLabel.hidden, elements.modelSelect.value], [false, true, "local"]);
  });

  it("shows only the model's label once it is fixed", function () {
    const { elements, panel } = setup();
    const view = views.run({ model: { options: [], selected: "opus", label: "Opus (Anthropic API)" } });

    panel.render(view);

    assert.deepStrictEqual([elements.modelSelect.hidden, elements.modelLabel.hidden, elements.modelLabel.textContent], [true, false, "Opus (Anthropic API)"]);
  });

  it("forwards a picked model", function () {
    const { elements, panel, listener } = setup();
    const view = views.run({ model: modelPicker });
    panel.render(view);

    new DispatchChange().run(elements.modelSelect, "opus");

    assert.deepStrictEqual(listener.models, ["opus"]);
  });

  it("forwards the gear button", function () {
    const { elements, panel } = setup();
    const settings = new SettingsListener();
    panel.listenSettings(settings);

    new DispatchClick().run(elements.settings);

    assert.strictEqual(settings.opens, 1);
  });

  it("shows floating without an anchor", function () {
    const { elements, panel } = setup();

    panel.show(undefined);

    assert.deepStrictEqual([elements.root.hidden, elements.root.classList.contains("forgejo-ask-floating")], [false, true]);
  });

  it("places itself by the anchor's row", function () {
    const { document, elements, panel } = setup();
    const row = document.querySelector("tr[data-line-type=add]");
    const cell = row?.querySelector("td.lines-code");
    if (row === null || cell === null || cell === undefined) {
      assert.fail("the fixture should have an added line");
    }
    new StubBoundingBox().run(row, 100, 0, 900, 20);

    panel.show(cell);

    assert.deepStrictEqual([elements.root.classList.contains("forgejo-ask-floating"), elements.root.style.top !== ""], [false, true]);
  });

  it("is expanded once shown", function () {
    const { panel } = setup();

    panel.show(undefined);

    assert.strictEqual(panel.isExpanded(), true);
  });

  it("is not expanded while hidden", function () {
    const { panel } = setup();
    panel.show(undefined);

    panel.hide();

    assert.strictEqual(panel.isExpanded(), false);
  });

  it("is not expanded while minimized", function () {
    const { elements, panel } = setup();
    panel.show(undefined);

    new DispatchClick().run(elements.minimize);

    assert.strictEqual(panel.isExpanded(), false);
  });

  it("expands a minimized panel when shown", function () {
    const { elements, panel } = setup();
    panel.show(undefined);
    new DispatchClick().run(elements.minimize);

    panel.show(undefined);

    assert.strictEqual(elements.root.classList.contains(PanelMinimizer.MINIMIZED_CLASS), false);
  });

  it("tells a minimized panel that an answer is arriving", function () {
    const { elements, panel } = setup();
    new DispatchClick().run(elements.minimize);

    const view = views.run({ busy: true });
    panel.render(view);

    assert.strictEqual(elements.notice.textContent, PanelMinimizer.ANSWERING);
  });

  it("shows an error in a minimized panel's header", function () {
    const { elements, panel } = setup();
    new DispatchClick().run(elements.minimize);

    const view = views.run({ status: "The backend is not reachable." });
    panel.render(view);

    assert.deepStrictEqual([elements.notice.hidden, elements.notice.textContent], [false, "The backend is not reachable."]);
  });

  it("clears the header notice", function () {
    const { elements, panel } = setup();
    new DispatchClick().run(elements.minimize);
    const view = views.run({ status: "The backend is not reachable." });
    panel.render(view);

    panel.clear();

    assert.deepStrictEqual([elements.notice.hidden, elements.notice.textContent], [true, ""]);
  });

  it("keeps no tool call in a cleared panel", function () {
    const { elements, panel } = setup();
    const view = views.run({ turns: [{ role: "assistant", text: "a", tools: [{ name: "Read", target: "secret.ts" }] }] });
    panel.render(view);

    panel.clear();

    assert.strictEqual(elements.log.innerHTML, "");
  });
});
