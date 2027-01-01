import { homedir } from "node:os";
import BackendConfigLoader from "../../config/BackendConfigLoader";
import EgressTargets from "../../container/EgressTargets";
import PairRunArgs from "../../container/PairRunArgs";
import ModelBaseUrlPolicy from "../../models/ModelBaseUrlPolicy";
import ModelCatalogLoader from "../../models/ModelCatalogLoader";
import ModelEndpoints from "../../models/ModelEndpoints";
import ModelEntryParser from "../../models/ModelEntryParser";
import ModelProviders from "../../models/ModelProviders";
import StdinVariables from "./StdinVariables";
import TrialNames from "./TrialNames";

// Prints podman's arguments for a trial, one per line: `trial.mjs <gateway|backend> <image>`. trial.sh
// runs it in the backend's image with the variables the backend will get, so a bad setting fails here.
// The arguments hold no secret.
const [container, image] = process.argv.slice(2);
if ((container !== "gateway" && container !== "backend") || image === undefined) {
  throw new Error("usage: trial.mjs <gateway|backend> <image>");
}

const env = process.env;
const homeDir = homedir();
const modelLoader = new ModelCatalogLoader(new ModelEntryParser(new ModelProviders(), new ModelBaseUrlPolicy()));
const config = new BackendConfigLoader(env, homeDir, modelLoader).load();
const targets = new EgressTargets(new ModelEndpoints(env));
const runArgs = new PairRunArgs(config, targets, image, TrialNames.PAIR);
const logOptions = ["--log-driver=none"];
const stdinOptions = new StdinVariables().options();
const args = container === "gateway" ? runArgs.gateway(logOptions) : runArgs.backend([...logOptions, ...stdinOptions], []);
process.stdout.write(`${args.join("\n")}\n`);
