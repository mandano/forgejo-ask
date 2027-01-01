/** Reads a label from a Containerfile: `LABEL key="value"`. */
export default class ReadContainerfileLabel {
  public run(containerfile: string, key: string): string | undefined {
    const pattern = new RegExp(`^LABEL\\s+${key}="([^"]*)"\\s*$`, "m");
    const match = pattern.exec(containerfile);
    return match?.[1];
  }
}
