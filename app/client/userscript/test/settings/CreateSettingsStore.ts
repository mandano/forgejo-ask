import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import SettingsStore from "../../src/settings/SettingsStore";
import ValueStore from "./ValueStore";

/** Settings in memory for the local backend on port 8787, with the given secret. */
export default class CreateSettingsStore {
  public run(secret = "s3cret"): SettingsStore {
    const store = new SettingsStore(new ValueStore(), new AskModeGuard());
    store.save({ backendUrl: "http://127.0.0.1:8787", secret });
    return store;
  }
}
