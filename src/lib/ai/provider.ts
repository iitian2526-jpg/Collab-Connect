import { z } from "zod";
import { generateWithGemini } from "./providers/gemini";
import { generateWithOpenAI } from "./providers/openai";

export interface ProviderGenerationResult<T> {
  data: T;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  usedFallback: boolean;
  fallbackReason?: string;
}

export interface AIProviderRequest<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
  deterministicFallback: () => T;
}

/**
 * Provider-agnostic AI execution layer.
 * Uses server-side env vars only; falls back cleanly to deterministic logic
 * when no API key is configured or if the external provider times out/errors.
 */
export async function executeStructuredAI<T>(
  req: AIProviderRequest<T>
): Promise<ProviderGenerationResult<T>> {
  const configuredProvider = (process.env.AI_PROVIDER ?? "deterministic").toLowerCase();

  if (configuredProvider === "gemini" && process.env.GEMINI_API_KEY) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
      const result = await generateWithGemini({
        apiKey: process.env.GEMINI_API_KEY,
        model,
        systemPrompt: req.systemPrompt,
        userPrompt: req.userPrompt,
      });
      const parsed = req.schema.safeParse(result.json);
      if (parsed.success) {
        return {
          data: parsed.data,
          provider: "gemini",
          model,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
          estimatedCostUsd:
            (result.promptTokens * 0.0000001) +
            (result.completionTokens * 0.0000004),
          usedFallback: false,
        };
      }
      return {
        data: req.deterministicFallback(),
        provider: "deterministic",
        model: "fallback-schema-mismatch",
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        estimatedCostUsd: 0,
        usedFallback: true,
        fallbackReason: "AI output failed strict schema validation; switched to deterministic fallback.",
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Provider error";
      return {
        data: req.deterministicFallback(),
        provider: "deterministic",
        model: "fallback-provider-error",
        promptTokens: 0,
        completionTokens: 0,
        estimatedCostUsd: 0,
        usedFallback: true,
        fallbackReason: `AI provider unavailable (${message}); deterministic results provided.`,
      };
    }
  }

  if (configuredProvider === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
      const result = await generateWithOpenAI({
        apiKey: process.env.OPENAI_API_KEY,
        model,
        systemPrompt: req.systemPrompt,
        userPrompt: req.userPrompt,
      });
      const parsed = req.schema.safeParse(result.json);
      if (parsed.success) {
        return {
          data: parsed.data,
          provider: "openai",
          model,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
          estimatedCostUsd:
            result.promptTokens * 0.00000015 +
            result.completionTokens * 0.0000006,
          usedFallback: false,
        };
      }
      return {
        data: req.deterministicFallback(),
        provider: "deterministic",
        model: "fallback-schema-mismatch",
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
        estimatedCostUsd: 0,
        usedFallback: true,
        fallbackReason:
          "AI output failed strict schema validation; switched to deterministic fallback.",
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Provider error";
      return {
        data: req.deterministicFallback(),
        provider: "deterministic",
        model: "fallback-provider-error",
        promptTokens: 0,
        completionTokens: 0,
        estimatedCostUsd: 0,
        usedFallback: true,
        fallbackReason: `AI provider unavailable (${message}); deterministic results provided.`,
      };
    }
  }

  // Default zero-cost deterministic provider
  const data = req.deterministicFallback();
  return {
    data,
    provider: "deterministic",
    model: "collabconnect-rules-v1",
    promptTokens: Math.ceil(req.userPrompt.length / 4),
    completionTokens: Math.ceil(JSON.stringify(data).length / 4),
    estimatedCostUsd: 0,
    usedFallback: false,
  };
}
