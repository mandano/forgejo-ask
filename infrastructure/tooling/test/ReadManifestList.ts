/** Reads a top-level list of strings from parsed JSON, such as `workspaces` of package.json. */
export default class ReadManifestList {
  public run(manifest: unknown, key: string): string[] | undefined {
    if (typeof manifest !== "object" || manifest === null || !(key in manifest)) {
      return undefined;
    }

    const value: unknown = Reflect.get(manifest, key);
    if (!Array.isArray(value)) {
      return undefined;
    }

    const items: string[] = [];
    for (const item of value) {
      if (typeof item !== "string") {
        return undefined;
      }

      items.push(item);
    }

    return items;
  }
}
