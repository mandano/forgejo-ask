import type ForgejoUserDto from "./ForgejoUserDto";
import type PullRequestRequestDto from "./PullRequestRequestDto";

/** The few calls of Forgejo's REST API the run needs, signed in as the run's admin. */
export default class ForgejoApi {
  public constructor(
    private readonly _fetch: typeof fetch,
    private readonly _origin: string,
    private readonly _user: ForgejoUserDto,
  ) {}

  public async createRepository(name: string): Promise<void> {
    await this.send("POST", "/api/v1/user/repos", { name, default_branch: "main" });
  }

  /**
   * Opens a PR and returns its number, or undefined while Forgejo doesn't know the pushed head
   * branch yet: it records a push asynchronously, so the call can 404 right after `git push`.
   */
  public async tryOpenPullRequest(request: PullRequestRequestDto): Promise<number | undefined> {
    const response = await this.request("POST", `/api/v1/repos/${this._user.name}/${request.repository}/pulls`, {
      head: request.head,
      base: request.base,
      title: request.title,
      body: request.body,
    });
    if (response.status === 404) {
      return undefined;
    }

    const body = await this.read(response);
    if (typeof body !== "object" || body === null || !("number" in body) || typeof body.number !== "number") {
      throw new Error("Forgejo answered the new PR without a number");
    }

    return body.number;
  }

  public async listIssueComments(repository: string, issue: number): Promise<unknown[]> {
    return this.list(`/api/v1/repos/${this._user.name}/${repository}/issues/${issue}/comments`);
  }

  public async listReviews(repository: string, pullRequest: number): Promise<unknown[]> {
    return this.list(`/api/v1/repos/${this._user.name}/${repository}/pulls/${pullRequest}/reviews`);
  }

  /**
   * The PR as `git format-patch` output, one `From <sha>` line per commit. Forgejo builds it from
   * the PR's own ref, which it updates asynchronously after a push, like the "Files changed" page.
   */
  public async pullRequestPatch(repository: string, pullRequest: number): Promise<string> {
    const path = `/api/v1/repos/${this._user.name}/${repository}/pulls/${pullRequest}.patch`;
    const response = await this.request("GET", path, undefined);
    await this.ensureOk(response);
    return response.text();
  }

  private async list(path: string): Promise<unknown[]> {
    const body = await this.send("GET", path, undefined);
    if (!Array.isArray(body)) {
      throw new Error(`GET ${path} answered with no list`);
    }

    return body;
  }

  private async send(method: string, path: string, body: object | undefined): Promise<unknown> {
    const response = await this.request(method, path, body);
    return this.read(response);
  }

  private async read(response: Response): Promise<unknown> {
    await this.ensureOk(response);
    return response.json();
  }

  private async ensureOk(response: Response): Promise<void> {
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Forgejo answered ${response.status}: ${text}`);
    }
  }

  private async request(method: string, path: string, body: object | undefined): Promise<Response> {
    const credentials = Buffer.from(`${this._user.name}:${this._user.password}`).toString("base64");
    const init: RequestInit = {
      method,
      headers: { authorization: `Basic ${credentials}`, "content-type": "application/json" },
    };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
    }

    return this._fetch(`${this._origin}${path}`, init);
  }
}
