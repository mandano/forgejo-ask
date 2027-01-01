import { homedir } from "node:os";
import BackendConfigLoader from "../config/BackendConfigLoader";
import ContainerEnvNames from "../container/ContainerEnvNames";
import EgressTargets from "../container/EgressTargets";
import PairRunArgs from "../container/PairRunArgs";
import ModelBaseUrlPolicy from "../models/ModelBaseUrlPolicy";
import ModelCatalogLoader from "../models/ModelCatalogLoader";
import ModelEndpoints from "../models/ModelEndpoints";
import ModelEntryParser from "../models/ModelEntryParser";
import ModelProviders from "../models/ModelProviders";
import BackendUnit from "./BackendUnit";
import ContainerServiceLines from "./ContainerServiceLines";
import GatewayUnit from "./GatewayUnit";
import SecretVariables from "./SecretVariables";
import ServiceNames from "./ServiceNames";
import ServiceVariables from "./ServiceVariables";
import UnitQuoting from "./UnitQuoting";

// Prints a systemd user unit: `units.mjs <gateway|backend> <image>`. The installer runs it in the
// backend's image, with the settings and secrets the backend will get, and writes the output to the
// user's unit folder. A bad setting fails here, before anything is replaced. The units hold no secret,
// only the names of podman's.
const [unit, image] = process.argv.slice(2);
if ((unit !== "gateway" && unit !== "backend") || image === undefined) {
  throw new Error("usage: units.mjs <gateway|backend> <image>");
}

const env = process.env;
const homeDir = homedir();
const modelLoader = new ModelCatalogLoader(new ModelEntryParser(new ModelProviders(), new ModelBaseUrlPolicy()));
const config = new BackendConfigLoader(env, homeDir, modelLoader).load();
const quoting = new UnitQuoting();
const serviceLines = new ContainerServiceLines(quoting);
const targets = new EgressTargets(new ModelEndpoints(env));
const runArgs = new PairRunArgs(config, targets, image, ServiceNames.PAIR);

function gatewayUnit(): string {
  const args = runArgs.gateway(ContainerServiceLines.RUN_OPTIONS);
  return new GatewayUnit(serviceLines, quoting).build(args);
}

function backendUnit(): string {
  const modelKeyEnvs = config.models.keyEnvs();
  const names = new ContainerEnvNames(modelKeyEnvs).find(env);
  const variables = new ServiceVariables(names, env, new SecretVariables(modelKeyEnvs));
  const settingNames = [...variables.settings.keys()];
  const args = runArgs.backend([...ContainerServiceLines.RUN_OPTIONS, ...variables.secretOptions], settingNames);
  return new BackendUnit(serviceLines, quoting).build(args, variables.settings);
}

const text = unit === "gateway" ? gatewayUnit() : backendUnit();
process.stdout.write(text);
