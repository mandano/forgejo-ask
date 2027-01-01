import type RouteDto from "./RouteDto";
import type RouteMatchDto from "./RouteMatchDto";

/** Finds the route for a method and a request URL. The query string is ignored. */
export default class RouteTable {
  public constructor(private readonly _routes: readonly RouteDto[]) {}

  public find(method: string | undefined, url: string | undefined): RouteMatchDto {
    const parsed = new URL(url ?? "/", "http://127.0.0.1");
    const allowed: string[] = [];

    for (const route of this._routes) {
      const params = route.path.match(parsed.pathname);
      if (params === undefined) {
        continue;
      }

      if (route.method === method) {
        return { kind: "found", endpoint: route.endpoint, params };
      }
      allowed.push(route.method);
    }

    return allowed.length === 0 ? { kind: "not-found" } : { kind: "method-not-allowed", allowed };
  }
}
