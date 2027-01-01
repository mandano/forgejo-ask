import type FakeScriptDto from "../src/model/FakeScriptDto";
import SignInPage from "../specs/pages/SignInPage";
import ShotFile from "./ShotFile";
import { expect, test } from "./showcaseTest";

// The answers are written by hand for the code in fixtures/parcel-shop; keep them true when it
// changes. The tool calls are real: the agent runs them in its checkout of the PR.
const RATES = "src/shipping/ShippingRates.ts";
const COST_FOR_LINE = 10;
const BAND_LINE = 11;
const ANSWER_TIMEOUT = { timeout: 45_000 };

const LINE_ANSWER: FakeScriptDto = {
  calls: [{ name: "Read", input: { file_path: RATES } }],
  answer: [
    "It costs **499 cents**. `<=` includes the upper limit, so 2 kg still falls into the first band.",
    "",
    "Two things follow from `find`:",
    "",
    "- The first match wins, so `BANDS` has to stay sorted by `upTo`.",
    "- Above 10 kg nothing matches, and `BULKY` (1899 cents) applies.",
  ].join("\n"),
};

const CALLERS_ANSWER: FakeScriptDto = {
  calls: [
    { name: "Grep", input: { pattern: "costFor\\(", path: "src", output_mode: "content" } },
    { name: "Read", input: { file_path: "src/checkout/Checkout.ts" } },
    { name: "Read", input: { file_path: "src/returns/ReturnLabel.ts" } },
  ],
  answer: [
    "Two places, and **one of them isn't in this diff**:",
    "",
    "- `src/checkout/Checkout.ts` is updated here: it passes `grams / 1000`.",
    "- `src/returns/ReturnLabel.ts` is unchanged and still passes **grams**.",
    "",
    "So a 1.2 kg return is looked up as 1200 kg and costs 1899 cents instead of 499.",
  ].join("\n"),
};

const RISK_ANSWER: FakeScriptDto = {
  calls: [
    { name: "Read", input: { file_path: RATES } },
    { name: "Grep", input: { pattern: "costFor\\(", path: "src", output_mode: "content" } },
  ],
  answer: [
    "The PR replaces two flat shipping prices with three weight bands and a bulky price.",
    "",
    "1. **The unit changes from grams to kilograms**, but the parameter is still a plain `number`, so the compiler can't find a caller that was missed. `ReturnLabel` is one.",
    "2. **Prices change:** parcels from 2 to 5 kg get cheaper (699 instead of 899 cents), those above 10 kg dearer (1899).",
    "3. There are no tests for the limits of the bands.",
  ].join("\n"),
};

test("a question about a line", async function ({ page, showcase, files, panel, fakeApi }) {
  await fakeApi.script(LINE_ANSWER);
  // Signed in, as a reviewer is: Forgejo's "+" and "Promote to comment" belong to the picture.
  await new SignInPage(page, showcase.run).signIn();
  await files.open("unified");
  await files.fileLineButton(RATES, BAND_LINE).click();
  await panel.modeSelect.selectOption("checkout");

  await panel.ask("What does a parcel of exactly 2 kg cost?");

  await expect(panel.lastAnswer).toContainText("applies.", ANSWER_TIMEOUT);
  await expect(panel.sendButton).toBeEnabled();
  await expect(panel.promoteButton).toBeVisible();
  await new ShotFile(page, "ask-a-line").takeAround([files.fileBox(RATES), panel.root]);
});

test("the files the agent read", async function ({ page, files, panel, fakeApi }) {
  await fakeApi.script(CALLERS_ANSWER);
  await files.open("unified");
  await files.fileLineButton(RATES, COST_FOR_LINE).click();
  await panel.modeSelect.selectOption("checkout");

  await panel.ask("Who else calls this?");

  await expect(panel.lastAnswer).toContainText("instead of 499.", ANSWER_TIMEOUT);
  await expect(panel.sendButton).toBeEnabled();
  await panel.toolSummary.click();
  await expect(panel.toolCalls.first()).toBeVisible();
  await new ShotFile(page, "who-else-calls-this").takeOnly(panel.root);
});

test("the request of a question", async function ({ page, files, panel, fakeApi }) {
  await fakeApi.script(LINE_ANSWER);
  await files.open("unified");
  await files.fileLineButton(RATES, BAND_LINE).click();
  await panel.modeSelect.selectOption("diff");
  await panel.ask("What does a parcel of exactly 2 kg cost?");
  await expect(panel.lastAnswer).toContainText("applies.", ANSWER_TIMEOUT);
  await expect(panel.sendButton).toBeEnabled();

  await panel.requestSummary.click();

  await expect(panel.requestText).toBeVisible();
  // The request's height follows the window's; a lower window keeps the image short.
  await page.setViewportSize({ width: 1120, height: 900 });
  await panel.root.scrollIntoViewIfNeeded();
  await new ShotFile(page, "show-request").takeOnly(panel.root);
});

test.describe("with the optional buttons", function () {
  test.use({ optionalButtons: true });

  test("a question about the whole PR", async function ({ page, files, panel, fakeApi }) {
    await fakeApi.script(RISK_ANSWER);
    await files.open("unified");
    await files.pullRequestButton.click();
    await panel.modeSelect.selectOption("checkout");

    await panel.ask("Summarize the risk in this PR");

    await expect(panel.lastAnswer).toContainText("limits of the bands.", ANSWER_TIMEOUT);
    await expect(panel.sendButton).toBeEnabled();
    await new ShotFile(page, "ask-about-the-pr").takeOnly(panel.root);
  });
});
