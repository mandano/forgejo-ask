import { homedir } from "node:os";
import SystemClock from "@forgejo-ask/shared/SystemClock";
import BackendConfigLoader from "../config/BackendConfigLoader";
import ConsoleLogger from "../logging/ConsoleLogger";
import ModelBaseUrlPolicy from "../models/ModelBaseUrlPolicy";
import ModelCatalogLoader from "../models/ModelCatalogLoader";
import ModelEndpoints from "../models/ModelEndpoints";
import ModelEntryParser from "../models/ModelEntryParser";
import ModelProviders from "../models/ModelProviders";
import CommandRunner from "../secrets/CommandRunner";
import KeyringSecrets from "../secrets/KeyringSecrets";
import SecretStoreFactory from "../secrets/SecretStoreFactory";
import BackendRunArgs from "./BackendRunArgs";
import ContainerEnvNames from "./ContainerEnvNames";
import ContainerPair from "./ContainerPair";
import ContainerStarter from "./ContainerStarter";
import EgressTargets from "./EgressTargets";
import GatewayRunArgs from "./GatewayRunArgs";
import LoopbackPorts from "./LoopbackPorts";
import ProxyEnv from "./ProxyEnv";

// Starts the backend with podman, as two containers of one image: the backend, which has no network,
// and a gateway that lets it reach its models and Forgejo only. The settings come from `.env`, as for `npm run start:backend`,
// and secrets left empty there come from the keyring. Loading the config here first means a bad
// setting fails before the container starts.
const env = process.env;
const clock = new SystemClock();
const logger = new ConsoleLogger(console, clock);
// The model list first: the keyring lookup and the container's variables need its key variables.
const modelLoader = new ModelCatalogLoader(new ModelEntryParser(new ModelProviders(), new ModelBaseUrlPolicy()));
const modelKeyEnvs = modelLoader.load(env).keyEnvs();
const commands = new CommandRunner();
const keyring = new SecretStoreFactory(commands, logger).create(env);
const keyringSecrets = await new KeyringSecrets(keyring, logger, modelKeyEnvs).find(env);
Object.assign(env, keyringSecrets);

const homeDir = homedir();
const config = new BackendConfigLoader(env, homeDir, modelLoader).load();

// The hosts the gateway lets the backend reach. A Forgejo or a model server (Ollama, LM Studio, …) on
// the host is reached through a forwarded port.
const endpoints = new ModelEndpoints(env);
const targets = new EgressTargets(endpoints);
const urls = targets.urls(config);
const authorities = targets.authorities(urls);
const forwardPorts = new LoopbackPorts().find(urls);
const envNames = new ContainerEnvNames(modelKeyEnvs).find(env);

const image = "localhost/forgejo-ask-backend";
const socketVolume = "forgejo-ask-sockets";
const gatewayRunArgs = new GatewayRunArgs({ image, name: "forgejo-ask-gateway", socketVolume, options: [] });
const backendRunArgs = new BackendRunArgs({ image, name: "forgejo-ask-backend", socketVolume, options: [] }, "forgejo-ask-data", new ProxyEnv());
const gatewayArgs = gatewayRunArgs.build(config.port, forwardPorts, authorities);
const backendArgs = backendRunArgs.build(config, envNames);

const starter = new ContainerStarter(env, logger);
const containers = new ContainerPair(starter);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => containers.stop());
}

process.exitCode = await containers.run(gatewayArgs, backendArgs);
