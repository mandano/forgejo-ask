import type EndpointInterface from "./EndpointInterface";

/** What `RouteTable` found for a request: an endpoint with its path parameters, a path known for other methods only, or nothing. */
type RouteMatchDto =
  | { kind: "found"; endpoint: EndpointInterface; params: ReadonlyMap<string, string> }
  | { kind: "method-not-allowed"; allowed: string[] }
  | { kind: "not-found" };

export default RouteMatchDto;
