import type RunInfoDto from "../../src/run/RunInfoDto";

export default class CreateRunInfo {
  public run(): RunInfoDto {
    return {
      forgejoOrigin: "http://127.0.0.1:3100",
      user: "e2e",
      password: "pw",
      repository: "demo",
      pullRequests: { chromium: 1, firefox: 2 },
      largePullRequests: { chromium: 3, firefox: 4 },
      pageCommits: {
        chromium: { branch: "pages/chromium", sha: "1111111111111111111111111111111111111111" },
        firefox: { branch: "pages/firefox", sha: "2222222222222222222222222222222222222222" },
      },
      anchoringPullRequests: {
        chromium: { number: 5, branch: "anchoring-chromium", firstCommit: "a1", secondCommit: "a2" },
        firefox: { number: 6, branch: "anchoring-firefox", firstCommit: "b1", secondCommit: "b2" },
      },
      fixtureWorkTree: "/scratch/work",
      backendUrl: "http://127.0.0.1:8788",
      secret: "run-secret",
      backendDataDir: "/scratch/backend",
      fakeApiUrl: "http://127.0.0.1:3101",
      userscriptPath: "/scratch/forgejo-ask.user.js",
      chromeExtensionPath: "/scratch/chrome-extension",
    };
  }
}
