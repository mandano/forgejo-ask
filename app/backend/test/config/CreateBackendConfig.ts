import type BackendConfig from "../../src/config/BackendConfig";
import ModelCatalog from "../../src/models/ModelCatalog";
import CreateModelEntry from "../models/CreateModelEntry";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

export default class CreateBackendConfig {
  public run(overrides: Partial<BackendConfig> = {}): BackendConfig {
    const entry = new CreateModelEntry().run();
    return {
      host: "127.0.0.1",
      port: 8787,
      secret: "0123456789abcdef0123",
      forgejo: new CreateForgejoInstances().run(),
      models: new ModelCatalog([entry], entry.id),
      maxBodyBytes: 4 * 1024 * 1024,
      defaultMode: "checkout",
      modes: ["diff", "checkout"],
      dataDir: "/h/.cache/forgejo-ask",
      repoCacheDays: 14,
      sessionDays: 30,
      localRoots: [],
      audit: false,
      ...overrides,
    };
  }
}
