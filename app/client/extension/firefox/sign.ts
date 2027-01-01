import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ReadVersion from "@forgejo-ask/extension/build/ReadVersion";
import SigningKeys from "./src/sign/SigningKeys";

// Packages the extension and has Mozilla sign it for distribution outside addons.mozilla.org
// ("unlisted"). This sends the extension and its source code to Mozilla. The signed .xpi lands in artifacts/.
const workspace = import.meta.dirname;
const root = path.join(workspace, "../../../..");
const envFile = path.join(root, ".env");
const envText = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
const signingKeys = new SigningKeys(process.env, envText);
const keys = signingKeys.run();
const readVersion = new ReadVersion();
const { version } = readVersion.run("firefox-extension");

// The source code first, since it refuses uncommitted changes.
execFileSync("npm", ["run", "source"], { cwd: workspace, stdio: "inherit" });
execFileSync("npm", ["run", "package"], { cwd: workspace, stdio: "inherit" });

const sourceFile = path.join(workspace, `artifacts/forgejo-ask-firefox-${version}-source.zip`);
const signArgs = ["sign", "--source-dir", "dist", "--artifacts-dir", "artifacts", "--channel", "unlisted", "--upload-source-code", sourceFile];
execFileSync("web-ext", signArgs, { cwd: workspace, stdio: "inherit", env: { ...process.env, ...keys } });
