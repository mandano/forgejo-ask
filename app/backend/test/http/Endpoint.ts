import type EndpointInterface from "../../src/http/EndpointInterface";

/** Records the path parameters of each request it handles; answers nothing. */
export default class Endpoint implements EndpointInterface {
  public readonly params: ReadonlyMap<string, string>[] = [];

  public async handle(
    _request: unknown,
    _response: unknown,
    _cors: Record<string, string>,
    params: ReadonlyMap<string, string>,
  ): Promise<void> {
    this.params.push(params);
  }
}
