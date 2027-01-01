type ContainerSettings = {
  /** The image built from the `Containerfile`. */
  image: string;
  /** The container's name, so a second start fails instead of running twice. */
  name: string;
  /** The named volume that holds the Unix sockets the backend's container and the gateway share. */
  socketVolume: string;
  /** Further `podman run` options, such as the log driver. */
  options: readonly string[];
};

export default ContainerSettings;
