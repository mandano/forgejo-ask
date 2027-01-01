import path from "node:path";
import { test as base } from "@playwright/test";
import GmSettingsInitScript from "../src/browser/GmSettingsInitScript";
import GmTrustInitScript from "../src/browser/GmTrustInitScript";
import MatchPattern from "../src/browser/MatchPattern";
import UserscriptHeader from "../src/browser/UserscriptHeader";
import UserscriptInitScript from "../src/browser/UserscriptInitScript";
import UserscriptInjector from "../src/browser/UserscriptInjector";
import type AnchoringPullRequestDto from "../src/forgejo/AnchoringPullRequestDto";
import FixtureRepository from "../src/forgejo/FixtureRepository";
import ForgejoApi from "../src/forgejo/ForgejoApi";
import type PageCommitDto from "../src/forgejo/PageCommitDto";
import GitRemoteUrl from "../src/forgejo/GitRemoteUrl";
import PushPullRequestHead from "../src/forgejo/PushPullRequestHead";
import FakeApiClient from "../src/model/FakeApiClient";
import ForgejoWriteFilter from "../src/privacy/ForgejoWriteFilter";
import ForgejoWriteWatcher from "../src/privacy/ForgejoWriteWatcher";
import LeftoverCheck from "../src/privacy/LeftoverCheck";
import CommandRunner from "../src/process/CommandRunner";
import Poll from "../src/process/Poll";
import RunInfoCodec from "../src/run/RunInfoCodec";
import type RunInfoDto from "../src/run/RunInfoDto";

type E2eFixtures = {
  /** What the global setup started. */
  run: RunInfoDto;
  /** This browser project's own PR. */
  pullRequest: number;
  /** This browser project's PR beyond the diff limits, with "Show more" and "Load diff". */
  largePullRequest: number;
  /** This browser project's branch with a `/` in its name, and its commit, for commit pages and file views. */
  pageCommit: PageCommitDto;
  /** This browser project's PR whose head the anchoring spec force-pushes. */
  anchoringPullRequest: AnchoringPullRequestDto;
  /** Force-pushes a commit to a PR's head and waits until the PR shows it. */
  pushHead: PushPullRequestHead;
  /** Signed in as the run's admin, for the privacy checks (comments, reviews). */
  forgejoApi: ForgejoApi;
  /** Every write request the page sent to Forgejo. */
  forgejoWrites: ForgejoWriteWatcher;
  /** The userscript's keys left in the page's localStorage. */
  leftoverKeys: () => Promise<string[]>;
  /** Reads what the fake Messages API received. */
  fakeApi: FakeApiClient;
  /** Whether the GM storage starts with the run's backend URL and secret; the settings spec turns it off. */
  presetSettings: boolean;
  /** Whether the preset settings tick "Ask about PR" and "Ask about file", which are off by default. */
  optionalButtons: boolean;
  /** Whether the user already trusts the test Forgejo; the trust spec turns it off and clicks through the dialog. */
  siteTrusted: boolean;
  /** Injects the GM shims, preset settings and the userscript; on by default. */
  userscript: undefined;
};

const shimsPath = path.join(import.meta.dirname, "..", "src", "browser", "gm-shims.js");
const FIXTURES_PATH = path.join(import.meta.dirname, "..", "fixtures");

/** Playwright's `test` with the harness's fixtures: every spec imports `test` from here. */
export const test = base.extend<E2eFixtures>({
  // Playwright reads a fixture's dependencies from the destructuring pattern, so this one is empty.
  // eslint-disable-next-line no-empty-pattern
  run: async function ({}, use) {
    const codec = new RunInfoCodec();
    const info = codec.decode(process.env[RunInfoCodec.VARIABLE]);
    await use(info);
  },
  pullRequest: async function ({ run }, use, testInfo) {
    const number = run.pullRequests[testInfo.project.name];
    if (number === undefined) {
      throw new Error(`The global setup made no PR for the project ${testInfo.project.name}`);
    }

    await use(number);
  },
  largePullRequest: async function ({ run }, use, testInfo) {
    const number = run.largePullRequests[testInfo.project.name];
    if (number === undefined) {
      throw new Error(`The global setup made no large PR for the project ${testInfo.project.name}`);
    }

    await use(number);
  },
  pageCommit: async function ({ run }, use, testInfo) {
    const commit = run.pageCommits[testInfo.project.name];
    if (commit === undefined) {
      throw new Error(`The global setup made no page commit for the project ${testInfo.project.name}`);
    }

    await use(commit);
  },
  anchoringPullRequest: async function ({ run }, use, testInfo) {
    const pullRequest = run.anchoringPullRequests[testInfo.project.name];
    if (pullRequest === undefined) {
      throw new Error(`The global setup made no anchoring PR for the project ${testInfo.project.name}`);
    }

    await use(pullRequest);
  },
  pushHead: async function ({ run, forgejoApi }, use) {
    // The global setup's clone holds every fixture commit; workers run one at a time, so they never push at once.
    const fixtures = path.join(FIXTURES_PATH, run.repository);
    const repository = new FixtureRepository(new CommandRunner(), fixtures, run.fixtureWorkTree);
    const remoteUrl = new GitRemoteUrl();
    const remote = remoteUrl.build(run.forgejoOrigin, { name: run.user, password: run.password }, run.repository);
    const push = new PushPullRequestHead(repository, forgejoApi, new Poll(100, 100), remote, run.repository);
    await use(push);
  },
  forgejoApi: async function ({ run }, use) {
    const api = new ForgejoApi(fetch, run.forgejoOrigin, { name: run.user, password: run.password });
    await use(api);
  },
  forgejoWrites: async function ({ page, run }, use) {
    const filter = new ForgejoWriteFilter(run.forgejoOrigin);
    const watcher = new ForgejoWriteWatcher(filter);
    watcher.watch(page);
    await use(watcher);
  },
  leftoverKeys: async function ({ page }, use) {
    const check = new LeftoverCheck();
    await use(async function () {
      const keys = await page.evaluate(function () {
        return Object.keys(localStorage);
      });
      return check.leftovers(keys);
    });
  },
  fakeApi: async function ({ run }, use) {
    const client = new FakeApiClient(fetch, run.fakeApiUrl);
    await use(client);
  },
  presetSettings: [true, { option: true }],
  optionalButtons: [false, { option: true }],
  siteTrusted: [true, { option: true }],
  userscript: [
    async function ({ context, run, presetSettings, optionalButtons, siteTrusted }, use) {
      if (siteTrusted) {
        const trustScript = new GmTrustInitScript();
        await context.addInitScript({ content: trustScript.source(run.forgejoOrigin) });
      }

      const userscriptScript = new UserscriptInitScript(new UserscriptHeader(), new MatchPattern());
      const injector = new UserscriptInjector(new GmSettingsInitScript(), userscriptScript, shimsPath);
      const preset = { backendUrl: run.backendUrl, secret: run.secret, showPageButton: optionalButtons, showFileButtons: optionalButtons };
      const settings = presetSettings ? preset : undefined;
      await injector.inject(context, run.userscriptPath, run.forgejoOrigin, settings);
      await use(undefined);
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
