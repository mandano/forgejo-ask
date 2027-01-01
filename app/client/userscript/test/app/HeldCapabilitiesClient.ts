import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type BackendOutage from "../../src/backend/BackendOutage";
import type CapabilitiesClientInterface from "../../src/backend/CapabilitiesClientInterface";

/** Holds each load until the test releases it, so replies can arrive out of order. */
export default class HeldCapabilitiesClient implements CapabilitiesClientInterface {
  public readonly pending: ((reply: CapabilitiesDto | BackendOutage) => void)[] = [];

  public load(): Promise<CapabilitiesDto | BackendOutage> {
    return new Promise((resolve) => this.pending.push(resolve));
  }
}
