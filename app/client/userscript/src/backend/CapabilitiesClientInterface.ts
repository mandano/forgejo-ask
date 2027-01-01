import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type BackendOutage from "./BackendOutage";

export default interface CapabilitiesClientInterface {
  /** What the backend offers for `owner/name`; else why it can't be asked or gives no valid reply. */
  load(repo: string): Promise<CapabilitiesDto | BackendOutage>;
}
