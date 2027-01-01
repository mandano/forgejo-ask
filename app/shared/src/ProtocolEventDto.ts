/**
 * The first SSE `data:` payload of every questions response: the version of the wire protocol the backend
 * speaks (`AskProtocol.VERSION`). A backend from before this event sends none; clients read that as version 1.
 */
type ProtocolEventDto = { type: "protocol"; version: number };

export default ProtocolEventDto;
