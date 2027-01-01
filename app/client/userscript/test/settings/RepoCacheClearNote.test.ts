import assert from "node:assert";
import { describe, it } from "node:test";
import RepoCacheClearNote from "../../src/settings/RepoCacheClearNote";
import OutageLabels from "../../src/ui/OutageLabels";

describe("RepoCacheClearNote", function () {
  const note = new RepoCacheClearNote(new OutageLabels());

  it("says when the backend wasn't reached", function () {
    assert.strictEqual(note.text("unreachable"), "The backend can't be reached, so nothing was cleared.");
  });

  it("says when the backend rejected the secret", function () {
    assert.strictEqual(note.text("secret-rejected"), "The backend rejected the secret, so nothing was cleared.");
  });

  it("says when an open thread still reads the code", function () {
    assert.strictEqual(note.text({ deleted: 0, inUse: 1 }), RepoCacheClearNote.IN_USE);
  });

  it("says when the code was deleted", function () {
    assert.strictEqual(note.text({ deleted: 1, inUse: 0 }), RepoCacheClearNote.DELETED);
  });

  it("says when there was nothing to delete", function () {
    assert.strictEqual(note.text({ deleted: 0, inUse: 0 }), RepoCacheClearNote.NOTHING);
  });
});
