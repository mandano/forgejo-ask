import type AskSettingsDto from "./AskSettingsDto";

export default interface SettingsStoreInterface {
  load(): AskSettingsDto;
  save(settings: AskSettingsDto): void;
}
