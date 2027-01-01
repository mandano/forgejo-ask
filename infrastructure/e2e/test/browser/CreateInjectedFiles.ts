import fs from "node:fs";
import path from "node:path";
import type CreateTemporaryDirectory from "../CreateTemporaryDirectory";
import CreateUserscript from "./CreateUserscript";

type InjectedFiles = {
  shims: string;
  userscript: string;
};

/** A shims file (`/* shims *\/`) and a built userscript (`/* userscript *\/`) matching the origin. */
export default class CreateInjectedFiles {
  public constructor(private readonly _createTemporaryDirectory: CreateTemporaryDirectory) {}

  public run(origin: string): InjectedFiles {
    const folder = this._createTemporaryDirectory.run();
    const shims = path.join(folder, "gm-shims.js");
    const userscript = path.join(folder, "forgejo-ask.user.js");
    fs.writeFileSync(shims, "/* shims */");
    const text = new CreateUserscript().run([`${origin}/*`], "/* userscript */");
    fs.writeFileSync(userscript, text);
    return { shims, userscript };
  }
}
