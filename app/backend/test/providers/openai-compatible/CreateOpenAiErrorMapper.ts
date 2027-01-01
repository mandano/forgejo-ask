import type LoggerInterface from "../../../src/logging/LoggerInterface";
import OpenAiErrorDetail from "../../../src/providers/openai-compatible/OpenAiErrorDetail";
import OpenAiErrorMapper from "../../../src/providers/openai-compatible/OpenAiErrorMapper";
import Logger from "../../logging/Logger";

/** An error mapper for the model "Qwen", with the real detail and a recording logger unless one is given. */
export default class CreateOpenAiErrorMapper {
  public run(keyEnv: string | undefined, logger: LoggerInterface = new Logger()): OpenAiErrorMapper {
    return new OpenAiErrorMapper("Qwen", keyEnv, new OpenAiErrorDetail(), logger);
  }
}
