import path from "node:path";
import type { Locator, Page } from "@playwright/test";

/** Writes one of the showcase page's images. */
export default class ShotFile {
  private static readonly FOLDER = path.join(import.meta.dirname, "..", "..", "..", "docs", "images");
  private static readonly MARGIN = 8;
  /** The badge floats over the page's corner, so it would be cut off in most images. */
  private static readonly STYLE = ".forgejo-ask-badge { visibility: hidden; }";

  public constructor(
    private readonly _page: Page,
    private readonly _name: string,
  ) {}

  /** One element, without the page around it. */
  public async takeOnly(element: Locator): Promise<void> {
    await this.take([element], 0);
  }

  /** The part of the window that holds all the elements, with a margin. */
  public async takeAround(elements: Locator[]): Promise<void> {
    await this.take(elements, ShotFile.MARGIN);
  }

  /** A part of the window, for an element no locator reaches. */
  public async takeBox(clip: { x: number; y: number; width: number; height: number }): Promise<void> {
    await this._page.screenshot({ path: this.path, clip, animations: "disabled", caret: "hide" });
  }

  private async take(elements: Locator[], margin: number): Promise<void> {
    let left = Infinity;
    let top = Infinity;
    let right = 0;
    let bottom = 0;
    for (const element of elements) {
      const box = await element.boundingBox();
      if (box === null) {
        throw new Error(`${this._name}: ${element.toString()} isn't visible`);
      }

      left = Math.min(left, box.x);
      top = Math.min(top, box.y);
      right = Math.max(right, box.x + box.width);
      bottom = Math.max(bottom, box.y + box.height);
    }

    const x = Math.max(0, left - margin);
    const y = Math.max(0, top - margin);
    const clip = { x, y, width: right + margin - x, height: bottom + margin - y };
    await this._page.screenshot({ path: this.path, clip, style: ShotFile.STYLE, animations: "disabled", caret: "hide" });
  }

  private get path(): string {
    return path.join(ShotFile.FOLDER, `${this._name}.png`);
  }
}
