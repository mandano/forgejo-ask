/** What podman calls the gateway's and the backend's container and the volumes they use. */
type PairNames = {
  gateway: string;
  backend: string;
  socketVolume: string;
  dataVolume: string;
};

export default PairNames;
