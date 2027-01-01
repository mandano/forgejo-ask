import path from "node:path";
import CheckOwnCodeOnly from "./CheckOwnCodeOnly";
import CreateManifests from "./CreateManifests";
import ListPackageImports from "./ListPackageImports";
import ReadLockedPackages from "./ReadLockedPackages";
import StageBackendPackage from "./StageBackendPackage";

// Entry point: `npm run package:backend`, after the backend's build. Writes `app/backend/package/`,
// the folder `publish.sh` publishes.
const rootDir = path.join(import.meta.dirname, "..", "..", "..", "..");
const stage = new StageBackendPackage(rootDir, new ReadLockedPackages(), new ListPackageImports(), new CheckOwnCodeOnly(), new CreateManifests());
const targetDir = path.join(rootDir, "app/backend/package");
stage.run(targetDir);
console.log(`Staged ${CreateManifests.NAME} in app/backend/package/.`);
