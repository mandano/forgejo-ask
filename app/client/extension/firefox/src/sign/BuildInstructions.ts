/** What Mozilla's reviewers read to rebuild the signed extension from the source archive. */
export default class BuildInstructions {
  public run(version: string): string {
    return `# Building Forgejo Ask for Firefox, version ${version}

Needs Node.js 26 and npm 11.21.3, as in the image docker.io/library/node:26.15.1-bookworm (Linux).
In the folder of this file:

    npm ci
    FORGEJO_ASK_EXTENSION_VERSION=${version} npm run build:firefox-extension

The extension is then in app/client/extension/firefox/dist/. esbuild bundles the TypeScript sources
into one file per script, without minifying them. The sources are in app/client/ and app/shared/.
`;
  }
}
