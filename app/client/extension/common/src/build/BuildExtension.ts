import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import type ExtensionManifest from "./ExtensionManifest";
import ManifestBase from "./ManifestBase";

/** Writes an extension's folder: the bundled scripts, the pages, the icons, the licence texts and the given manifest. */
export default class BuildExtension {
  private static readonly ROOT = path.join(import.meta.dirname, "../..");
  private static readonly SOURCE_FOLDER = path.join(BuildExtension.ROOT, "src");
  private static readonly REPOSITORY_ROOT = path.join(BuildExtension.ROOT, "../../../..");
  /** They travel with every copy of the extension: the GPL asks for its text, the MIT licence of the bundled icon for its notice. */
  public static readonly LICENCE_FILES: readonly string[] = ["LICENSE", "LICENSE-EXCEPTION.md", "THIRD-PARTY-NOTICES.md"];
  private static readonly ENTRY_POINTS = {
    background: "src/background/main.ts",
    content: "src/content/main.ts",
    options: "src/options/main.ts",
    popup: "src/popup/main.ts",
  };
  private static readonly PAGES: readonly string[] = ["options/options.html", "options/options.css", "popup/popup.html", "popup/popup.css"];

  public constructor(private readonly _outputFolder: string) {}

  /** The folder is emptied first, so a file of an older build can't stay in it. */
  public async run(manifest: ExtensionManifest): Promise<void> {
    fs.rmSync(this._outputFolder, { recursive: true, force: true });
    await this.bundle();
    const icons = ManifestBase.ICON_SIZES.map((size) => `icons/icon-${size}.png`);
    for (const file of [...BuildExtension.PAGES, ...icons]) {
      this.copy(BuildExtension.SOURCE_FOLDER, file);
    }

    for (const file of BuildExtension.LICENCE_FILES) {
      this.copy(BuildExtension.REPOSITORY_ROOT, file);
    }

    const json = JSON.stringify(manifest, undefined, 2);
    const manifestFile = path.join(this._outputFolder, "manifest.json");
    fs.writeFileSync(manifestFile, `${json}\n`);
  }

  /** `absWorkingDir` is fixed because the bundles name their source files relative to it: the same checkout gives the same bytes. */
  private async bundle(): Promise<void> {
    await build({
      absWorkingDir: BuildExtension.ROOT,
      entryPoints: BuildExtension.ENTRY_POINTS,
      outdir: this._outputFolder,
      bundle: true,
      format: "iife",
      target: "es2022",
      charset: "utf8",
      legalComments: "none",
    });
  }

  private copy(folder: string, file: string): void {
    const source = path.join(folder, file);
    const name = path.basename(file);
    const target = path.join(this._outputFolder, name);
    fs.copyFileSync(source, target);
  }
}
