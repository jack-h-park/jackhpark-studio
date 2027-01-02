/**
 * LLM and embedding provider factory functions.
 *
 * Creates provider-specific model instances based on runtime configuration.
 * Each function uses dynamic imports to avoid loading unused provider SDKs.
 */

import type { EmbeddingsInterface } from "@langchain/core/embeddings";
import type { BaseLanguageModelInterface } from "@langchain/core/language_models/base";

import type { EmbeddingSpace } from "@/lib/core/embedding-spaces";
import type { ModelProvider } from "@/lib/shared/model-provider";
import { getLmStudioRuntimeConfig } from "@/lib/core/lmstudio";
import { requireProviderApiKey, resolveLlmModel } from "@/lib/core/model-provider";
import { getOllamaRuntimeConfig } from "@/lib/core/ollama";
import { OllamaUnavailableError } from "@/lib/server/ollama-provider";

type ReasoningEffort = "none" | "low" | "medium" | "high";

export async function createEmbeddingsInstance(
  selection: EmbeddingSpace,
): Promise<EmbeddingsInterface> {
  // Adapter over lib/core/embeddings so query-time vectors come from the
  // exact same provider calls as ingestion-time vectors. The LangChain
  // provider wrappers used previously preprocess text differently (e.g.
  // OpenAIEmbeddings strips newlines), which silently skews similarity
  // against an index built by embedTexts.
  const { embedTexts } = await import("@/lib/core/embeddings");
  const embedOptions = {
    provider: selection.provider,
    model: selection.model,
    embeddingModelId: selection.embeddingModelId,
    embeddingSpaceId: selection.embeddingSpaceId,
  };
  return {
    embedDocuments: (texts: string[]) => embedTexts(texts, embedOptions),
    embedQuery: async (text: string) =>
      (await embedTexts([text], embedOptions))[0] ?? [],
  };
}

export async function createChatModel(
  provider: ModelProvider,
  modelName: string,
  temperature: number,
  maxTokens: number,
  reasoningEffort?: ReasoningEffort,
): Promise<BaseLanguageModelInterface> {
  switch (provider) {
    case "openai": {
      const { ChatOpenAI } = await import("@langchain/openai");
      const apiKey = requireProviderApiKey("openai");
      const supportsSampling =
        resolveLlmModel({ modelId: modelName, model: modelName })
          .supportsSampling !== false;
      const supportsReasoningEffort =
        resolveLlmModel({ modelId: modelName, model: modelName })
          .supportsReasoningEffort === true;
      const isSol62 = modelName === "gpt-6.2-sol";
      const effort =
        isSol62 && reasoningEffort === "none" ? "low" : reasoningEffort;
      // This SDK version does not recognize Sol 6.2 as a reasoning model.
      const completionOptions =
        isSol62 || modelName === "gpt-6-luna"
          ? {
              modelKwargs: {
                max_completion_tokens: maxTokens,
                ...(isSol62 && effort ? { reasoning_effort: effort } : {}),
              },
            }
          : { maxTokens };
      return new ChatOpenAI({
        model: modelName,
        apiKey,
        ...(supportsSampling ? { temperature } : {}),
        ...completionOptions,
        ...(!isSol62 && supportsReasoningEffort && effort
          ? { reasoning: { effort } }
          : {}),
        streaming: true,
      });
    }
    case "gemini": {
      const { ChatGoogleGenerativeAI } =
        await import("@langchain/google-genai");
      const apiKey = requireProviderApiKey("gemini");
      return new ChatGoogleGenerativeAI({
        model: modelName,
        apiKey,
        temperature,
        streaming: true,
        maxOutputTokens: maxTokens,
      });
    }
    case "anthropic": {
      const { ChatAnthropic } = await import("@langchain/anthropic");
      const apiKey = requireProviderApiKey("anthropic");
      // Some Anthropic models reject sampling params with HTTP 400. The
      // catalog marks them supportsSampling=false; omit temperature so the
      // LangChain client does not forward it.
      const supportsSampling =
        resolveLlmModel({ modelId: modelName, model: modelName })
          .supportsSampling !== false;
      return new ChatAnthropic({
        model: modelName,
        apiKey,
        ...(supportsSampling ? { temperature } : {}),
        streaming: true,
        maxTokens,
        // Haiku 5.5 thinks by default and Haiku 4.5 did not; maxTokens is sized
        // for the answer alone.
        ...(modelName.startsWith("claude-haiku-5")
          ? { thinking: { type: "disabled" as const } }
          : {}),
        // The Anthropic SDK already retries 429/5xx with exponential backoff and
        // honors Retry-After (default 2 attempts). Raise it so short bursts on a
        // low usage tier ride out the rate limit instead of surfacing as errors.
        maxRetries: 5,
      });
    }
    case "lmstudio": {
      const { ChatOpenAI } = await import("@langchain/openai");
      const config = getLmStudioRuntimeConfig();
      if (!config.enabled || !config.baseUrl) {
        throw new Error("LM Studio provider is disabled or missing base URL.");
      }
      return new ChatOpenAI({
        model: modelName,
        apiKey: "lm-studio",
        configuration: {
          baseURL: config.baseUrl,
        },
        temperature,
        streaming: true,
        maxTokens,
      });
    }
    case "ollama": {
      const { ChatOllama } =
        await import("@langchain/community/chat_models/ollama");
      const config = getOllamaRuntimeConfig();
      if (!config.enabled || !config.baseUrl) {
        throw new OllamaUnavailableError(
          "Ollama provider is disabled in this environment.",
        );
      }
      return new ChatOllama({
        baseUrl: config.baseUrl,
        model: modelName ?? config.defaultModel,
        temperature,
      }) as unknown as BaseLanguageModelInterface;
    }
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}
