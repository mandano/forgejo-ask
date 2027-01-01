import { expect, test } from "../specs/extension/extensionTest";
import ExtensionScenario from "../specs/extension/ExtensionScenario";
import ShotFile from "./ShotFile";

test.use({ viewport: { width: 700, height: 700 } });

test("the settings of the Chrome extension", async function ({ page, run, pullRequest, options, settings }) {
  const scenario = new ExtensionScenario(page, run, pullRequest);
  await scenario.setUp(options, settings);

  await settings.open();

  await expect(settings.host).toBeAttached();
  // Only the dialog: the page behind it shows Forgejo's header with its logo, which would need an attribution.
  const dialog = await settings.dialogBox();
  await new ShotFile(page, "extension-settings").takeBox(dialog);
});
