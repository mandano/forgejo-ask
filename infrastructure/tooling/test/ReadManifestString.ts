/** Reads one string field from parsed JSON, such as `["engines", "node"]` of package.json. */
export default class ReadManifestString {
  public run(manifest: unknown, keys: string[]): string | undefined {
    let value: unknown = manifest;
    for (const key of keys) {
      if (typeof value !== "object" || value === null || !(key in value)) {
        return undefined;
      }

      value = Reflect.get(value, key);
    }

    return typeof value === "string" ? value : undefined;
  }
}
