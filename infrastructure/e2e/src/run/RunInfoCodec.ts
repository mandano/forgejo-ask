import type PageCommitDto from "../forgejo/PageCommitDto";
import type AnchoringPullRequestDto from "../forgejo/AnchoringPullRequestDto";
import type RunInfoDto from "./RunInfoDto";

/** Turns the run's info into the environment variable the workers read, and back. */
export default class RunInfoCodec {
  public static readonly VARIABLE = "FORGEJO_ASK_E2E_RUN";

  public encode(info: RunInfoDto): string {
    return JSON.stringify(info);
  }

  public decode(text: string | undefined): RunInfoDto {
    if (text === undefined) {
      throw new Error(`${RunInfoCodec.VARIABLE} is not set; run the specs through the global setup`);
    }

    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) {
      throw new Error(`${RunInfoCodec.VARIABLE} is not an object`);
    }

    return {
      forgejoOrigin: this.string(value, "forgejoOrigin"),
      user: this.string(value, "user"),
      password: this.string(value, "password"),
      repository: this.string(value, "repository"),
      pullRequests: this.pullRequests(value, "pullRequests"),
      largePullRequests: this.pullRequests(value, "largePullRequests"),
      pageCommits: this.pageCommits(value),
      anchoringPullRequests: this.anchoringPullRequests(value),
      fixtureWorkTree: this.string(value, "fixtureWorkTree"),
      backendUrl: this.string(value, "backendUrl"),
      secret: this.string(value, "secret"),
      backendDataDir: this.string(value, "backendDataDir"),
      fakeApiUrl: this.string(value, "fakeApiUrl"),
      userscriptPath: this.string(value, "userscriptPath"),
      chromeExtensionPath: this.string(value, "chromeExtensionPath"),
    };
  }

  private string(value: object, key: string): string {
    const field: unknown = Reflect.get(value, key);
    if (typeof field !== "string") {
      throw new Error(`${RunInfoCodec.VARIABLE} lacks the string ${key}`);
    }

    return field;
  }

  private pageCommits(value: object): Record<string, PageCommitDto> {
    const field = this.object(value, "pageCommits");
    const commits: Record<string, PageCommitDto> = {};
    for (const [project, entry] of Object.entries(field)) {
      if (typeof entry !== "object" || entry === null) {
        throw new Error(`${RunInfoCodec.VARIABLE} has no page commit for ${project}`);
      }

      commits[project] = { branch: this.string(entry, "branch"), sha: this.string(entry, "sha") };
    }

    return commits;
  }

  private anchoringPullRequests(value: object): Record<string, AnchoringPullRequestDto> {
    const field = this.object(value, "anchoringPullRequests");
    const pullRequests: Record<string, AnchoringPullRequestDto> = {};
    for (const [project, entry] of Object.entries(field)) {
      if (typeof entry !== "object" || entry === null) {
        throw new Error(`${RunInfoCodec.VARIABLE} has no anchoring PR for ${project}`);
      }

      const number: unknown = Reflect.get(entry, "number");
      if (typeof number !== "number") {
        throw new Error(`${RunInfoCodec.VARIABLE} has no PR number for ${project} in anchoringPullRequests`);
      }

      pullRequests[project] = {
        number,
        branch: this.string(entry, "branch"),
        firstCommit: this.string(entry, "firstCommit"),
        secondCommit: this.string(entry, "secondCommit"),
      };
    }

    return pullRequests;
  }

  private object(value: object, key: string): object {
    const field: unknown = Reflect.get(value, key);
    if (typeof field !== "object" || field === null) {
      throw new Error(`${RunInfoCodec.VARIABLE} lacks ${key}`);
    }

    return field;
  }

  private pullRequests(value: object, key: string): Record<string, number> {
    const field = this.object(value, key);
    const pullRequests: Record<string, number> = {};
    for (const [project, number] of Object.entries(field)) {
      if (typeof number !== "number") {
        throw new Error(`${RunInfoCodec.VARIABLE} has no PR number for ${project} in ${key}`);
      }

      pullRequests[project] = number;
    }

    return pullRequests;
  }
}
