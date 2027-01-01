/**
 * Refuses a bundle that contains code of an npm package. The published package must hold our own
 * code only: the Agent SDK and Claude Code may not be redistributed. esbuild names the source of
 * each part in a comment (`// ../../node_modules/openai/index.mjs`).
 */
export default class CheckOwnCodeOnly {
  private static readonly PACKAGE_SOURCE = /^\s*\/\/ \S*node_modules\/\S+/m;
  private static readonly OWN_SOURCE = /^\s*\/\/ \S*src\/\S+\.ts$/m;

  public run(name: string, bundle: string): void {
    const source = CheckOwnCodeOnly.PACKAGE_SOURCE.exec(bundle);
    if (source !== null) {
      throw new Error(`${name} contains code of an npm package: ${source[0].trim()}`);
    }

    // Without any source comment, as in a minified bundle, the check above would prove nothing.
    if (!CheckOwnCodeOnly.OWN_SOURCE.test(bundle)) {
      throw new Error(`${name} doesn't name its sources, so its content can't be checked`);
    }
  }
}
