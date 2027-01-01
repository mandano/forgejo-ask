import assert from "node:assert";
import { describe, it } from "node:test";
import CreateButtonPreferences from "./CreateButtonPreferences";

describe("ButtonPreferences", function () {
  it("hides the page button by default", function () {
    const preferences = new CreateButtonPreferences().run();

    assert.strictEqual(preferences.showsPageButton(), false);
  });

  it("hides the file buttons by default", function () {
    const preferences = new CreateButtonPreferences().run();

    assert.strictEqual(preferences.showsFileButtons(), false);
  });

  it("shows the page button when it is ticked", function () {
    const preferences = new CreateButtonPreferences().run({ page: true });

    assert.strictEqual(preferences.showsPageButton(), true);
  });

  it("shows the file buttons when they are ticked", function () {
    const preferences = new CreateButtonPreferences().run({ file: true });

    assert.strictEqual(preferences.showsFileButtons(), true);
  });

  it("keeps the file buttons hidden when only the page button is ticked", function () {
    const preferences = new CreateButtonPreferences().run({ page: true });

    assert.strictEqual(preferences.showsFileButtons(), false);
  });

  it("keeps the line buttons next to the plus by default", function () {
    const preferences = new CreateButtonPreferences().run();

    assert.strictEqual(preferences.putsLineButtonsAtEnd(), false);
  });

  it("puts the line buttons at the end when it is ticked", function () {
    const preferences = new CreateButtonPreferences().run({ atEnd: true });

    assert.strictEqual(preferences.putsLineButtonsAtEnd(), true);
  });
});
