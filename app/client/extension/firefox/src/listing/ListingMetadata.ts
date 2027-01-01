import type ListingMetadataDto from "./ListingMetadataDto";
import type StoreListing from "./StoreListing";

/**
 * What goes to addons.mozilla.org with a listed version, so the add-on's page there always has the
 * texts of `store-listing.md`. The licence is a custom one: Mozilla's list has GPL-3.0-only, but no
 * GPL-3.0-or-later.
 */
export default class ListingMetadata {
  private static readonly LOCALE = "en-US";
  private static readonly CATEGORIES: readonly string[] = ["web-development"];
  private static readonly VERSION = "{version}";

  public constructor(private readonly _listing: StoreListing) {}

  public run(version: string): ListingMetadataDto {
    const note = this._listing.section("Note for the reviewer");
    return {
      categories: [...ListingMetadata.CATEGORIES],
      summary: this.localised("Summary"),
      description: this.localised("Description"),
      privacy_policy: this.localised("Privacy policy"),
      homepage: this.localised("Homepage"),
      version: {
        custom_license: { name: this.localised("Licence name"), text: this.localised("Licence text") },
        approval_notes: note.replaceAll(ListingMetadata.VERSION, version),
      },
    };
  }

  private localised(heading: string): Record<string, string> {
    return { [ListingMetadata.LOCALE]: this._listing.section(heading) };
  }
}
