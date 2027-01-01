/** Reads the default value of a build argument from a Containerfile: `ARG NAME=value`. */
export default class ReadContainerfileArg {
  public run(containerfile: string, name: string): string | undefined {
    const pattern = new RegExp(`^ARG\\s+${name}=(\\S+)\\s*$`, "m");
    const match = pattern.exec(containerfile);
    return match?.[1];
  }
}
