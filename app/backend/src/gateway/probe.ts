import { connect } from "node:net";
import GatewaySockets from "./GatewaySockets";

// Run in the gateway's container (`podman exec … gatewayProbe.mjs`): exits with 0 once the proxy
// answers on its socket, which is when the backend's container may start. The file alone says nothing,
// since the volume keeps it from the last run.
const socket = connect(GatewaySockets.EGRESS);
socket.once("connect", () => process.exit(0));
socket.once("error", () => process.exit(1));
