import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type BackendOutage from "../../src/backend/BackendOutage";
import type CapabilitiesClientInterface from "../../src/backend/CapabilitiesClientInterface";

/** Answers with `reply`, which a test may change between loads. Not reached unless a reply is given. */
export default class CapabilitiesClient implements CapabilitiesClientInterface {
  public readonly repos: string[] = [];

  public constructor(public reply: CapabilitiesDto | BackendOutage = "unreachable") {}

  public async load(repo: string): Promise<CapabilitiesDto | BackendOutage> {
    this.repos.push(repo);
    return this.reply;
  }
}
