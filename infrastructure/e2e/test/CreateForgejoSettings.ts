import type ForgejoSettings from "../src/forgejo/ForgejoSettings";

export default class CreateForgejoSettings {
  public run(): ForgejoSettings {
    return { workPath: "/scratch/forgejo", port: 3100, runUser: "tester", secretKey: "secret-key" };
  }
}
