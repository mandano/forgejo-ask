import assert from "node:assert";
import { describe, it } from "node:test";
import FileSourceContext from "../../src/context/FileSourceContext";
import type FileLocationDto from "../../src/forgejo/FileLocationDto";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import CreateButtonPreferences from "../settings/CreateButtonPreferences";
import CreateAppRuntime from "./CreateAppRuntime";

describe("FileSourceContext", function () {
  const runtime = new CreateAppRuntime().run();
  const location: FileLocationDto = {
    kind: "file",
    owner: "spike",
    repo: "p11",
    refKind: "branch",
    ref: "feat/x",
    sha: CreateFileViewPage.SHA,
    path: "src/lib/math.ts",
  };
  const buttons = new CreateButtonPreferences().run();

  it("puts the buttons on the file view's rows", function () {
    const context = new FileSourceContext(runtime, location, buttons);

    assert.ok(context.layout === ButtonLayouts.FILE_VIEW);
  });

  it("puts the line buttons at the end when that is ticked", function () {
    const atEnd = new CreateButtonPreferences().run({ atEnd: true });
    const context = new FileSourceContext(runtime, location, atEnd);

    assert.deepStrictEqual(context.layout, { ...ButtonLayouts.FILE_VIEW, lineButtonsAtEnd: true });
  });

  it("shares one file loader", function () {
    const context = new FileSourceContext(runtime, location, buttons);

    assert.ok(context.file === context.file);
  });

  it("shares one line source", function () {
    const context = new FileSourceContext(runtime, location, buttons);

    assert.ok(context.lineSource === context.lineSource);
  });

  it("shares one request source", function () {
    const context = new FileSourceContext(runtime, location, buttons);

    assert.ok(context.requests === context.requests);
  });

  it("shares one row reader", function () {
    const context = new FileSourceContext(runtime, location, buttons);

    assert.ok(context.reader === context.reader);
  });
});
