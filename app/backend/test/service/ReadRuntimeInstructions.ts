/**
 * The instructions of a Containerfile's last stage that decide what a container finds at run time:
 * base image, system packages, folders, user, environment and command. Left out are the comments,
 * the labels, and how the backend and its npm packages get in.
 */
export default class ReadRuntimeInstructions {
  private static readonly KEPT = /^(FROM|WORKDIR|USER|ENV|EXPOSE|CMD|RUN apt-get|RUN mkdir)\b/;

  public run(containerfile: string): string[] {
    const withoutComments = containerfile.replaceAll(/^#.*\n/gm, "");
    const joined = withoutComments.replaceAll(/\s*\\\n\s*/g, " ");
    const lines = joined.split("\n");
    const lastStage = lines.findLastIndex((line) => line.startsWith("FROM "));
    return lines.slice(lastStage).filter((line) => ReadRuntimeInstructions.KEPT.test(line));
  }
}
