import type PathTemplate from "@forgejo-ask/shared/PathTemplate";
import type EndpointInterface from "./EndpointInterface";

/** One route of the API: method and path template, and the endpoint that handles it. */
type RouteDto = {
  method: "GET" | "POST" | "DELETE";
  path: PathTemplate;
  endpoint: EndpointInterface;
};

export default RouteDto;
