/** Where a bridge listens or connects: a TCP host and port, or a Unix socket's path. */
type SocketAddressDto = { host: string; port: number } | { path: string };

export default SocketAddressDto;
