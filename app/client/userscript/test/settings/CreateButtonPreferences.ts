import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ButtonPreferences from "../../src/settings/ButtonPreferences";
import SettingsStore from "../../src/settings/SettingsStore";
import ValueStore from "./ValueStore";

/** Button preferences over settings in memory, with the given options ticked; none by default. */
export default class CreateButtonPreferences {
  public run(shown: { page?: boolean; file?: boolean; atEnd?: boolean } = {}): ButtonPreferences {
    const store = new SettingsStore(new ValueStore(), new AskModeGuard());
    const flags = { showPageButton: shown.page, showFileButtons: shown.file, lineButtonsAtEnd: shown.atEnd };
    store.save({ backendUrl: "http://127.0.0.1:8787", secret: "", ...flags });
    return new ButtonPreferences(store);
  }
}
