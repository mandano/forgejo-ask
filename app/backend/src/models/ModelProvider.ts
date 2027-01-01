/**
 * The API a model is reached through. `openai-compatible` is Chat Completions, which OpenAI,
 * Mistral, OpenRouter, Gemini's compatible endpoint, Ollama, LM Studio and vLLM all offer.
 */
type ModelProvider = "anthropic" | "openai-compatible";

export default ModelProvider;
