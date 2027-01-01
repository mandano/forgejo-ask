/** A host and port a connection goes to; the host in lower case, an IPv6 address in brackets. */
type EgressTargetDto = {
  host: string;
  port: number;
};

export default EgressTargetDto;
