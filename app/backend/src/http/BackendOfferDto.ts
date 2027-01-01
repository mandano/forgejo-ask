import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";

/** What the backend offers for every repository: the capabilities without the repository's local clones. Built once at startup. */
type BackendOfferDto = Omit<CapabilitiesDto, "localRepos">;

export default BackendOfferDto;
