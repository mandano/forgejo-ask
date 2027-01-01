import type RepoSettingsDto from "./RepoSettingsDto";

export default interface RepoSettingsStoreInterface {
  /** The settings of this page's repository; empty when none are stored. */
  load(): RepoSettingsDto;
  save(settings: RepoSettingsDto): void;
  /** Deletes everything stored for this repository. */
  forget(): void;
}
