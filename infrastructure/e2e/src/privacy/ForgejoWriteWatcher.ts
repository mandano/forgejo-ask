import type ForgejoWriteFilter from "./ForgejoWriteFilter";
import type RequestSourceInterface from "./RequestSourceInterface";

/** Collects every write request a page sends to Forgejo, for a spec to assert there was none. */
export default class ForgejoWriteWatcher {
  private readonly _writes: string[] = [];

  public constructor(private readonly _filter: ForgejoWriteFilter) {}

  public get writes(): string[] {
    return [...this._writes];
  }

  public watch(page: RequestSourceInterface): void {
    page.on("request", (request) => this.record(request.method(), request.url()));
  }

  private record(method: string, url: string): void {
    const request = { method, url };
    if (this._filter.isWrite(request)) {
      this._writes.push(`${method} ${url}`);
    }
  }
}
