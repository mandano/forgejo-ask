import { builtinModules } from "node:module";
import { buildSync } from "esbuild";

/** The npm packages that built bundles import, sorted. Node's own modules are left out. */
export default class ListPackageImports {
  /** `files` are absolute paths. */
  public run(files: readonly string[]): string[] {
    const result = buildSync({
      entryPoints: [...files],
      bundle: true,
      packages: "external",
      platform: "node",
      format: "esm",
      write: false,
      metafile: true,
      outdir: "unused",
      logLevel: "silent",
    });
    const names = new Set<string>();
    for (const output of Object.values(result.metafile.outputs)) {
      for (const { path: specifier, external } of output.imports) {
        if (external === true && !this.isBuiltin(specifier)) {
          const name = this.packageName(specifier);
          names.add(name);
        }
      }
    }

    return [...names].sort();
  }

  private isBuiltin(specifier: string): boolean {
    return specifier.startsWith("node:") || builtinModules.includes(specifier);
  }

  /** `openai/streaming` belongs to `openai`, `@anthropic-ai/sdk/core` to `@anthropic-ai/sdk`. */
  private packageName(specifier: string): string {
    const length = specifier.startsWith("@") ? 2 : 1;
    const parts = specifier.split("/").slice(0, length);
    return parts.join("/");
  }
}
