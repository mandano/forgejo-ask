import type VersionLabelDto from "@forgejo-ask/extension/build/VersionLabelDto";

/**
 * Whether a checkout is a release: three numbers and nothing after them. A build between two
 * releases has a fourth number or a `+dirty` label, and must never be listed: Mozilla takes every
 * version number once, and the listed version has to be one that everyone can rebuild from its tag.
 */
export default class ReleaseVersion {
  private static readonly RELEASE = /^\d+\.\d+\.\d+$/;

  public isRelease(version: VersionLabelDto): boolean {
    return ReleaseVersion.RELEASE.test(version.label);
  }
}
