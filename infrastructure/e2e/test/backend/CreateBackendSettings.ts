import type BackendSettings from "../../src/backend/BackendSettings";

export default class CreateBackendSettings {
  public run(): BackendSettings {
    return {
      port: 8788,
      secret: "run-secret",
      allowedOrigin: "http://127.0.0.1:3100",
      modelUrl: "http://127.0.0.1:3101",
      dataDir: "/scratch/backend",
    };
  }
}
