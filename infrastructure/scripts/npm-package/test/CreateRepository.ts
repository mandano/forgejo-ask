import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** A temporary folder with the files the staging reads. `remove()` deletes every folder it made. */
export default class CreateRepository {
  private static readonly README = path.join(import.meta.dirname, "../PackageReadme.md");
  private readonly _folders: string[] = [];

  /** `mainBundle` is the text of `main.mjs`. */
  public run(mainBundle: string): string {
    const prefix = path.join(os.tmpdir(), "forgejo-ask-npm-package-");
    const root = fs.mkdtempSync(prefix);
    this._folders.push(root);
    const readme = fs.readFileSync(CreateRepository.README, "utf8");
    const files = {
      "app/backend/dist/main.mjs": mainBundle,
      "app/backend/dist/gateway.mjs": "// src/gateway/main.ts\n",
      "app/backend/dist/bridges.mjs": "// src/gateway/bridges.ts\n",
      "app/backend/dist/gatewayProbe.mjs": "// src/gateway/probe.ts\n",
      "app/backend/dist/units.mjs": "// src/service/main.ts\n",
      "app/backend/dist/trial.mjs": "// src/service/trial/main.ts\n",
      "app/backend/src/service/Containerfile": "FROM scratch\n",
      "app/backend/src/service/forgejo-ask.sh": "#!/bin/sh\n",
      "app/backend/src/service/trial.sh": "#!/bin/sh\n",
      "app/backend/package.json": '{"name":"backend","private":true,"version":"1.2.3","engines":{"node":">=26"}}',
      "infrastructure/scripts/npm-package/PackageReadme.md": readme,
      "LICENSE": "GPL",
      "LICENSE-EXCEPTION.md": "exception",
      "package-lock.json": '{"packages":{"node_modules/openai":{"version":"7.1.0"},"node_modules/tsx":{"version":"4.0.0","dev":true}}}',
    };
    for (const [name, text] of Object.entries(files)) {
      this.write(root, name, text);
    }

    return root;
  }

  public remove(): void {
    for (const folder of this._folders.splice(0)) {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  }

  private write(root: string, name: string, text: string): void {
    const file = path.join(root, name);
    const folder = path.dirname(file);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(file, text);
  }
}
