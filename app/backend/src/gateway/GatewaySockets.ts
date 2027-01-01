/**
 * The Unix sockets the two containers share, in a volume of their own. Not below `/tmp` or `/run`:
 * podman puts a `tmpfs` there in a read-only container, and a socket in it reaches no other container.
 */
export default class GatewaySockets {
  public static readonly DIR = "/sockets";
  /** The gateway's proxy listens here; the backend's container connects. */
  public static readonly EGRESS = "/sockets/egress.sock";
  /** The backend's container listens here; the gateway passes the published port's connections on. */
  public static readonly BACKEND = "/sockets/backend.sock";
}
