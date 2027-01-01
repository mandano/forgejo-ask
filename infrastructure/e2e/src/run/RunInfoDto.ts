import type PageCommitDto from "../forgejo/PageCommitDto";
import type AnchoringPullRequestDto from "../forgejo/AnchoringPullRequestDto";

/**
 * What the global setup started, handed to the specs. They run in worker processes, so it travels
 * as JSON in an environment variable (RunInfoCodec).
 */
type RunInfoDto = {
  forgejoOrigin: string;
  /** The run's throwaway admin; owns the fixture repositories. */
  user: string;
  password: string;
  repository: string;
  /** One PR per browser project, so the Chromium and Firefox runs of a spec never share one. */
  pullRequests: Record<string, number>;
  /** One PR per browser project that exceeds Forgejo's diff limits, so "Show more" and "Load diff" appear. */
  largePullRequests: Record<string, number>;
  /** One branch and commit per browser project, for the commit page and file view specs. */
  pageCommits: Record<string, PageCommitDto>;
  /** One PR per browser project whose head the anchoring spec force-pushes between two versions. */
  anchoringPullRequests: Record<string, AnchoringPullRequestDto>;
  /** The fixture repository's local clone, which holds every commit the specs push. */
  fixtureWorkTree: string;
  backendUrl: string;
  secret: string;
  /** The backend's data folder, so a spec can check what an agent session leaves there. */
  backendDataDir: string;
  fakeApiUrl: string;
  /** The userscript built for this run's origin. */
  userscriptPath: string;
  /** The folder with the Chrome extension built for this run. */
  chromeExtensionPath: string;
};

export default RunInfoDto;
