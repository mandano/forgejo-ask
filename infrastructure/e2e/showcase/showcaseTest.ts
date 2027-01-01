import RunInfoCodec from "../src/run/RunInfoCodec";
import type RunInfoDto from "../src/run/RunInfoDto";
import { test as base } from "../specs/e2eTest";
import AskPanelPage from "../specs/pages/AskPanelPage";
import PullRequestFilesPage from "../specs/pages/PullRequestFilesPage";
import OpenShowcasePullRequest from "./OpenShowcasePullRequest";

type WorkerFixtures = {
  /** The run with the showcase's repository in place of the specs' one, and its PR. */
  showcase: { run: RunInfoDto; pullRequest: number };
};

type TestFixtures = {
  files: PullRequestFilesPage;
  panel: AskPanelPage;
};

export const test = base.extend<TestFixtures, WorkerFixtures>({
  showcase: [
    // eslint-disable-next-line no-empty-pattern
    async function ({}, use) {
      const codec = new RunInfoCodec();
      const run = codec.decode(process.env[RunInfoCodec.VARIABLE]);
      const open = new OpenShowcasePullRequest(run);
      const pullRequest = await open.run();
      await use({ run: { ...run, repository: OpenShowcasePullRequest.REPOSITORY }, pullRequest });
    },
    { scope: "worker" },
  ],
  files: async function ({ page, showcase }, use) {
    await use(new PullRequestFilesPage(page, showcase.run, showcase.pullRequest));
  },
  panel: async function ({ page }, use) {
    await use(new AskPanelPage(page));
  },
});

export { expect } from "@playwright/test";
