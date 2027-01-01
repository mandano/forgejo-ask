import type ProtocolEventDto from "@forgejo-ask/shared/ProtocolEventDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";

type SseParseResultDto = {
  events: (StreamEventDto | ProtocolEventDto)[];
  /** An incomplete message at the end of the buffer; prepend it to the next chunk. */
  rest: string;
};

export default SseParseResultDto;
