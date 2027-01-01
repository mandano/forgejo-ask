import type PairNames from "../container/PairNames";

/**
 * The names the installed service uses. Its containers and volumes are not those of
 * `npm run start:container`: the units remove their containers by name, and uninstalling removes the
 * volumes, neither of which may touch a backend started from a checkout.
 */
export default class ServiceNames {
  public static readonly GATEWAY_UNIT = "forgejo-ask-gateway.service";
  public static readonly BACKEND_UNIT = "forgejo-ask-backend.service";
  public static readonly GATEWAY_CONTAINER = "forgejo-ask-service-gateway";
  public static readonly BACKEND_CONTAINER = "forgejo-ask-service-backend";
  public static readonly PAIR: PairNames = {
    gateway: ServiceNames.GATEWAY_CONTAINER,
    backend: ServiceNames.BACKEND_CONTAINER,
    socketVolume: "forgejo-ask-service-sockets",
    dataVolume: "forgejo-ask-service-data",
  };
}
