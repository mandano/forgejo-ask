/** The package names in the `dependencies` and `devDependencies` of a parsed package.json. */
export default class ReadDependencyNames {
  private static readonly FIELDS = ["dependencies", "devDependencies"];

  public run(manifest: unknown): Set<string> {
    const names = new Set<string>();
    if (typeof manifest !== "object" || manifest === null) {
      return names;
    }

    for (const field of ReadDependencyNames.FIELDS) {
      const value: unknown = Reflect.get(manifest, field);
      if (typeof value === "object" && value !== null) {
        for (const name of Object.keys(value)) {
          names.add(name);
        }
      }
    }

    return names;
  }
}
