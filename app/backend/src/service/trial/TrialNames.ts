import type PairNames from "../../container/PairNames";

/**
 * The names a trial (`install.sh --try`) uses. They differ from the installed service's and from
 * `npm run start:container`'s, since a trial removes everything with its names when it ends.
 * `trial.sh` holds the same ones.
 */
export default class TrialNames {
  public static readonly PAIR: PairNames = {
    gateway: "forgejo-ask-trial-gateway",
    backend: "forgejo-ask-trial-backend",
    socketVolume: "forgejo-ask-trial-sockets",
    dataVolume: "forgejo-ask-trial-data",
  };
}
