import { expect, test } from "./e2eTest";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";
import SettingsPopupPage from "./pages/SettingsPopupPage";

// The settings popup. GM storage starts empty here: the settings are typed in,
// as a new user would. The shims keep GM storage in sessionStorage, which survives a reload.
test.use({ presetSettings: false });

test.describe("the settings popup", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const url = `${run.forgejoOrigin}/${run.user}/${run.repository}/pulls/${pullRequest}/files`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const popup = new SettingsPopupPage(page);
    await popup.open();
    await popup.backendUrl.fill(run.backendUrl);
    await popup.secret.fill(run.secret);
  });

  test("saves the backend URL into GM storage", async function ({ page, run }) {
    const popup = new SettingsPopupPage(page);

    await popup.save();

    expect(await popup.storedValue("backendUrl")).toBe(JSON.stringify(run.backendUrl));
  });

  test("saves the secret into GM storage", async function ({ page, run }) {
    const popup = new SettingsPopupPage(page);

    await popup.save();

    expect(await popup.storedValue("secret")).toBe(JSON.stringify(run.secret));
  });

  test("lets the userscript reach the backend after a reload", async function ({ page, run, pullRequest }) {
    const popup = new SettingsPopupPage(page);
    const files = new PullRequestFilesPage(page, run, pullRequest);
    await popup.save();

    await files.reload();

    await expect(files.rowsWithoutButton).toHaveCount(0);
  });

  test("shows an empty secret field when opened again", async function ({ page }) {
    const popup = new SettingsPopupPage(page);
    await popup.save();

    await popup.open();

    await expect(popup.secret).toHaveValue("");
  });

  test("never renders the saved secret into its markup", async function ({ page, run }) {
    const popup = new SettingsPopupPage(page);
    await popup.save();

    await popup.open();

    const markup = await popup.markup();
    expect(markup.includes(run.secret)).toBe(false);
  });

  test("keeps the saved secret when saved again with an empty field", async function ({ page, run }) {
    const popup = new SettingsPopupPage(page);
    await popup.save();
    await popup.open();

    await popup.save();

    expect(await popup.storedValue("secret")).toBe(JSON.stringify(run.secret));
  });

  test("closes on the close button without saving", async function ({ page }) {
    const popup = new SettingsPopupPage(page);

    await popup.close();

    expect(await popup.storedValue("backendUrl")).toBeUndefined();
  });

  test("forgets this repository's settings", async function ({ page, run }) {
    const popup = new SettingsPopupPage(page);
    const key = `repo:${run.user}/${run.repository}`;
    await popup.repoMode.selectOption("diff");
    await popup.save();
    expect(await popup.storedValue(key)).not.toBeUndefined();
    await popup.open();

    await popup.forgetRepository();

    expect(await popup.storedValue(key)).toBeUndefined();
  });

  test("keeps the settings for all repositories when forgetting this one's", async function ({ page, run }) {
    const popup = new SettingsPopupPage(page);
    await popup.repoMode.selectOption("diff");
    await popup.save();
    await popup.open();

    await popup.forgetRepository();

    expect(await popup.storedValue("backendUrl")).toBe(JSON.stringify(run.backendUrl));
  });
});
