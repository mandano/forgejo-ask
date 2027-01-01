import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AskListenerInterface from "./AskListenerInterface";

export default interface AskClientInterface {
  ask(request: AskRequestDto, listener: AskListenerInterface, signal: AbortSignal): Promise<void>;
}
