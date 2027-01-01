/** The metadata addons.mozilla.org takes with a listed version. Its field names are Mozilla's. */
type ListingMetadataDto = {
  categories: string[];
  summary: Record<string, string>;
  description: Record<string, string>;
  privacy_policy: Record<string, string>;
  homepage: Record<string, string>;
  version: {
    custom_license: { name: Record<string, string>; text: Record<string, string> };
    approval_notes: string;
  };
};

export default ListingMetadataDto;
