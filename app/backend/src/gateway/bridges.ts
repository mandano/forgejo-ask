import SystemClock from "@forgejo-ask/shared/SystemClock";
import ConsoleLogger from "../logging/ConsoleLogger";
import GatewaySockets from "./GatewaySockets";
import SocketBridge from "./SocketBridge";
import SocketJoiner from "./SocketJoiner";

// Preloaded into the backend's process in its container (`node --import bridges.mjs main.mjs`),
// which has no network. It connects the backend's port and the proxy port on the container's
// loopback to the gateway's sockets. The launcher sets both variables.
const port = Number(process.env.FORGEJO_ASK_PORT);
const proxyPort = Number(process.env.FORGEJO_ASK_PROXY_PORT);
const clock = new SystemClock();
const logger = new ConsoleLogger(console, clock);
const joiner = new SocketJoiner();
const egress = new SocketBridge({ path: GatewaySockets.EGRESS }, joiner, logger);
await egress.listen({ host: "127.0.0.1", port: proxyPort });
const ingress = new SocketBridge({ host: "127.0.0.1", port }, joiner, logger);
await ingress.listen({ path: GatewaySockets.BACKEND });
