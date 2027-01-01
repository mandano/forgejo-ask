import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { FullConfig } from "@playwright/test";
import BackendEnvironment from "../backend/BackendEnvironment";
import BackendProcess from "../backend/BackendProcess";
import ChromeExtensionBuild from "../browser/ChromeExtensionBuild";
import UserscriptBuild from "../browser/UserscriptBuild";
import type AnchoringPullRequestDto from "../forgejo/AnchoringPullRequestDto";
import FixtureRepository from "../forgejo/FixtureRepository";
import ForgejoAdmin from "../forgejo/ForgejoAdmin";
import ForgejoApi from "../forgejo/ForgejoApi";
import ForgejoCommand from "../forgejo/ForgejoCommand";
import ForgejoConfig from "../forgejo/ForgejoConfig";
import ForgejoServer from "../forgejo/ForgejoServer";
import GitRemoteUrl from "../forgejo/GitRemoteUrl";
import type ForgejoSettings from "../forgejo/ForgejoSettings";
import OpenPullRequest from "../forgejo/OpenPullRequest";
import type PageCommitDto from "../forgejo/PageCommitDto";
import FakeAnswer from "../model/FakeAnswer";
import FakeMessagesApi from "../model/FakeMessagesApi";
import FakeToolCalls from "../model/FakeToolCalls";
import StreamEventText from "../model/StreamEventText";
import CommandRunner from "../process/CommandRunner";
import FreePort from "../process/FreePort";
import HttpProbe from "../process/HttpProbe";
import Poll from "../process/Poll";
import PortProbe from "../process/PortProbe";
import ProcessLauncher from "../process/ProcessLauncher";
import RunInfoCodec from "./RunInfoCodec";

// The Playwright global setup, and the harness's composition root: it starts Forgejo, seeds it
// with one PR per browser project, builds the userscript for the run's origin and the Chrome extension, and starts the fake
// Messages API and the built backend. The specs get all of it through RunInfoCodec.VARIABLE. The
// returned function is the teardown: it stops everything and deletes the run's scratch folder.

const E2E_ROOT = path.join(import.meta.dirname, "..", "..");
const REPOSITORY_ROOT = path.join(E2E_ROOT, "..", "..");
const REPOSITORY = "demo";
const started = Date.now();

function log(message: string): void {
  const seconds = (Date.now() - started) / 1000;
  console.log(`[e2e +${seconds.toFixed(1)}s] ${message}`);
}

export default async function globalSetup(config: FullConfig): Promise<() => Promise<void>> {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "forgejo-ask-e2e-"));
  const launcher = new ProcessLauncher();
  const answer = new FakeAnswer();
  const toolCalls = new FakeToolCalls(answer, new StreamEventText());
  const fake = new FakeMessagesApi(answer, toolCalls, 50);
  const teardown = async function (): Promise<void> {
    await launcher.stopAll();
    if (fake.isListening) {
      await fake.stop();
    }
    fs.rmSync(scratch, { recursive: true, force: true });
    log("teardown done");
  };

  await startOrTearDown(config, scratch, launcher, fake, teardown);
  return teardown;
}

// A setup that fails halfway must not leave Forgejo or the backend running.
async function startOrTearDown(config: FullConfig, scratch: string, launcher: ProcessLauncher, fake: FakeMessagesApi, teardown: () => Promise<void>): Promise<void> {
  try {
    return await start(config, scratch, launcher, fake);
  } catch (error) {
    await teardown();
    throw error;
  }
}

async function start(config: FullConfig, scratch: string, launcher: ProcessLauncher, fake: FakeMessagesApi): Promise<void> {
  const runner = new CommandRunner();
  const freePort = new FreePort();
  const poll = new Poll(300, 100);
  const forgejoPort = await freePort.find();
  const settings: ForgejoSettings = {
    workPath: path.join(scratch, "forgejo"),
    port: forgejoPort,
    runUser: os.userInfo().username,
    secretKey: crypto.randomBytes(32).toString("hex"),
  };
  fs.mkdirSync(settings.workPath);
  const forgejoConfig = new ForgejoConfig();
  const origin = forgejoConfig.origin(settings);
  const command = new ForgejoCommand(settings);
  const configText = forgejoConfig.render(settings);
  fs.writeFileSync(command.configPath, configText);

  const user = { name: "e2e", password: crypto.randomBytes(16).toString("hex") };
  const admin = new ForgejoAdmin(runner, command);
  admin.migrate();
  admin.createAdmin(user);
  const probe = new HttpProbe(fetch);
  const server = new ForgejoServer(launcher, command, probe, poll);
  await server.start(origin);
  log(`Forgejo is up at ${origin}`);

  const api = new ForgejoApi(fetch, origin, user);
  await api.createRepository(REPOSITORY);
  const fixtures = path.join(E2E_ROOT, "fixtures", REPOSITORY);
  const workTree = path.join(scratch, "work");
  const repository = new FixtureRepository(runner, fixtures, workTree);
  const remoteUrl = new GitRemoteUrl();
  const remote = remoteUrl.build(origin, user, REPOSITORY);
  repository.init();
  repository.commit("main", "Add the greeter");
  repository.push(remote, "main");
  const openPullRequest = new OpenPullRequest(api, poll);
  const pullRequests: Record<string, number> = {};
  for (const project of config.projects) {
    const branch = `feature-${project.name}`;
    repository.branch(branch, "main");
    repository.commit("feature", `Trim the name (${project.name})`);
    repository.push(remote, branch);
    pullRequests[project.name] = await openPullRequest.run({
      repository: REPOSITORY,
      head: branch,
      base: "main",
      title: `Trim the name (${project.name})`,
      body: "A fixture PR of the browser tests.",
    });
  }
  // Four new files, one over MAX_GIT_DIFF_LINES and two past MAX_GIT_DIFF_FILES: "Load diff" and "Show more".
  const largePullRequests: Record<string, number> = {};
  for (const project of config.projects) {
    const branch = `large-${project.name}`;
    repository.branch(branch, "main");
    repository.commit("large", `Add the time helpers (${project.name})`);
    repository.push(remote, branch);
    largePullRequests[project.name] = await openPullRequest.run({
      repository: REPOSITORY,
      head: branch,
      base: "main",
      title: `Add the time helpers (${project.name})`,
      body: "A fixture PR of the browser tests, larger than the diff limits.",
    });
  }
  // A branch whose name holds a `/`, with one commit that has a title and a body: no PR, just its commit page and file view.
  const pageCommits: Record<string, PageCommitDto> = {};
  for (const project of config.projects) {
    const branch = `pages/${project.name}`;
    repository.branch(branch, "main");
    repository.commit("feature", `Trim the name (pages, ${project.name})\n\nSo that a name typed with spaces is greeted without them.`);
    repository.push(remote, branch);
    pageCommits[project.name] = { branch, sha: repository.head() };
  }
  // A new file whose second version adds three lines on top and drops reset(): one thread moves, one is orphaned.
  const anchoringPullRequests: Record<string, AnchoringPullRequestDto> = {};
  for (const project of config.projects) {
    const branch = `anchoring-${project.name}`;
    repository.branch(`${branch}-second`, "main");
    repository.commit("anchoring-second", `Add the counter (${project.name})`);
    const secondCommit = repository.head();
    repository.branch(branch, "main");
    repository.commit("anchoring-first", `Add the counter (${project.name})`);
    const firstCommit = repository.head();
    repository.push(remote, branch);
    const number = await openPullRequest.run({
      repository: REPOSITORY,
      head: branch,
      base: "main",
      title: `Add the counter (${project.name})`,
      body: "A fixture PR of the browser tests, force-pushed by the anchoring spec.",
    });
    anchoringPullRequests[project.name] = { number, branch, firstCommit, secondCommit };
  }
  log(`seeded PRs ${JSON.stringify(pullRequests)}, large PRs ${JSON.stringify(largePullRequests)}, anchoring PRs ${JSON.stringify(anchoringPullRequests)}, page commits ${JSON.stringify(pageCommits)}`);

  const userscriptPath = path.join(scratch, "forgejo-ask.user.js");
  const userscriptBuild = new UserscriptBuild(runner, REPOSITORY_ROOT);
  userscriptBuild.run(origin, userscriptPath);
  log("userscript built");
  const chromeExtensionPath = path.join(scratch, "chrome-extension");
  const chromeExtensionBuild = new ChromeExtensionBuild(runner, REPOSITORY_ROOT);
  chromeExtensionBuild.run(chromeExtensionPath);
  log("Chrome extension built");

  const fakePort = await fake.start(0);
  const fakeApiUrl = `http://127.0.0.1:${fakePort}`;
  const secret = crypto.randomBytes(24).toString("hex");
  const dataDir = path.join(scratch, "backend");
  fs.mkdirSync(dataDir);
  const backendPort = await freePort.find();
  const bundle = path.join(REPOSITORY_ROOT, "app", "backend", "dist", "main.mjs");
  const backend = new BackendProcess(launcher, new BackendEnvironment(), new PortProbe(), poll, bundle);
  const backendUrl = await backend.start({ port: backendPort, secret, allowedOrigin: origin, modelUrl: fakeApiUrl, dataDir });
  log(`backend is up at ${backendUrl}`);

  const codec = new RunInfoCodec();
  process.env[RunInfoCodec.VARIABLE] = codec.encode({
    forgejoOrigin: origin,
    user: user.name,
    password: user.password,
    repository: REPOSITORY,
    pullRequests,
    largePullRequests,
    pageCommits,
    anchoringPullRequests,
    fixtureWorkTree: workTree,
    backendUrl,
    secret,
    backendDataDir: dataDir,
    fakeApiUrl,
    userscriptPath,
    chromeExtensionPath,
  });
}
