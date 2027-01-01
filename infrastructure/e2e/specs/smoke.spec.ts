import { expect, test } from "./e2eTest";

// The harness works end to end: Forgejo serves the seeded PR, the userscript is injected on its
// "Files changed" page, reaches the backend for the page's capabilities and adds its buttons.
test.describe("smoke", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    // Never wait for "networkidle" on Forgejo pages: it doesn't settle.
    await page.goto(`${run.forgejoOrigin}/${run.user}/${run.repository}/pulls/${pullRequest}/files`, { waitUntil: "domcontentloaded" });
  });

  test("the userscript adds Ask buttons to the PR's diff", async function ({ page }) {
    const buttons = page.locator(".forgejo-ask-button");

    await expect(buttons.first()).toBeAttached();
  });

  test("opening the page sends no write request to Forgejo", async function ({ page, forgejoWrites }) {
    await expect(page.locator(".forgejo-ask-button").first()).toBeAttached();

    expect(forgejoWrites.writes).toEqual([]);
  });

  test("opening the page leaves no thread in localStorage", async function ({ page, leftoverKeys }) {
    await expect(page.locator(".forgejo-ask-button").first()).toBeAttached();

    expect(await leftoverKeys()).toEqual([]);
  });

  test("the PR has no comment and no review", async function ({ page, run, pullRequest, forgejoApi }) {
    await expect(page.locator(".forgejo-ask-button").first()).toBeAttached();

    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
