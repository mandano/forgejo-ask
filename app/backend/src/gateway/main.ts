import SystemClock from "@forgejo-ask/shared/SystemClock";
import ConsoleLogger from "../logging/ConsoleLogger";
import EgressAllowList from "./EgressAllowList";
import EgressForwarder from "./EgressForwarder";
import EgressProxy from "./EgressProxy";
import type EgressTargetDto from "./EgressTargetDto";
import EgressTargetParser from "./EgressTargetParser";
import EgressTunnel from "./EgressTunnel";
import ForwardedHeaders from "./ForwardedHeaders";
import GatewaySockets from "./GatewaySockets";
import SocketBridge from "./SocketBridge";
import SocketJoiner from "./SocketJoiner";

// The gateway container: `gateway.mjs <port> <host:port>...`. It passes the published port's
// connections to the backend's container, which has no network, and lets that container reach the
// listed hosts only. It gets no secret and no setting besides these arguments.
const [rawPort, ...rawTargets] = process.argv.slice(2);
const port = Number(rawPort);
const parser = new EgressTargetParser();
const targets: EgressTargetDto[] = [];
for (const raw of rawTargets) {
  const target = parser.fromAuthority(raw);
  if (target === undefined) {
    throw new Error(`not a host:port: ${JSON.stringify(raw)}`);
  }

  targets.push(target);
}

const clock = new SystemClock();
const logger = new ConsoleLogger(console, clock);
const joiner = new SocketJoiner();
const allowList = new EgressAllowList(targets);
const tunnel = new EgressTunnel(joiner);
const forwarder = new EgressForwarder(new ForwardedHeaders());
const proxy = new EgressProxy(allowList, parser, tunnel, forwarder, logger);
await proxy.listen(GatewaySockets.EGRESS);
const ingress = new SocketBridge({ path: GatewaySockets.BACKEND }, joiner, logger);
await ingress.listen({ host: "0.0.0.0", port });

function shutdown(): void {
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// The launcher starts the backend's container once this line appears.
const allowed = allowList.describe();
logger.info(`the backend can reach: ${allowed}`, "gateway");
