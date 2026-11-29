import "server-only";

import { GoogleGenAI, FinishReason, ThinkingLevel } from "@google/genai";
import { buildContext } from "./context";
import type { DemoConfig } from "./config";
import { AssistantProviderError, makePrompt, systemInstructions, type SelectionProvider } from "./service";

export function createGeminiProvider(config: DemoConfig): SelectionProvider {
  const client = new GoogleGenAI({ apiKey: config.apiKey, vertexai: false, apiVersion: "v1beta",
    httpOptions: { baseUrl: "https://generativelanguage.googleapis.com", timeout: 6000, retryOptions: { attempts: 1 } } });
  return async ({ context, signal }) => {
    if (!["air", "pollutant", "limits", "proxy"].includes(context.intent)) throw new AssistantProviderError("malformed");
    const approved = buildContext(context.intent, { now: 0, demo: true });
    if (approved.id !== context.id) throw new AssistantProviderError("malformed");
    const prompt = makePrompt(approved);
    if (Buffer.byteLength(prompt) > 6000) throw new AssistantProviderError("malformed");
    const ids = approved.cards.map(({ id }) => id);
    try {
      const response = await client.models.generateContent({
        model: config.model, contents: prompt,
        config: {
          abortSignal: signal, systemInstruction: systemInstructions, temperature: 0,
          responseMimeType: "application/json", automaticFunctionCalling: { disable: true }, maxOutputTokens: 350, candidateCount: 1,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseJsonSchema: {
            type: "object", additionalProperties: false,
            required: ["schemaVersion", "contextId", "intent", "cardIds", "style"],
            properties: {
              schemaVersion: { type: "integer", minimum: 1, maximum: 1 },
              contextId: { type: "string", enum: [context.id] },
              intent: { type: "string", enum: [context.intent] },
              cardIds: { type: "array", minItems: 1, maxItems: 8, items: { type: "string", enum: ids } },
              style: { type: "string", enum: ["summary", "steps"] },
            },
          },
        },
      });
      const finish = response.candidates?.[0]?.finishReason;
      if (response.promptFeedback?.blockReason || (finish && [
        FinishReason.SAFETY, FinishReason.PROHIBITED_CONTENT, FinishReason.BLOCKLIST, FinishReason.SPII,
      ].includes(finish))) throw new AssistantProviderError("blocked");
      const answer = response.text;
      if (finish !== FinishReason.STOP || !answer || Buffer.byteLength(answer) > 2500) throw new AssistantProviderError("malformed");
      try { return JSON.parse(answer) as unknown; }
      catch { throw new AssistantProviderError("malformed"); }
    } catch (error) {
      if (error instanceof AssistantProviderError) throw error;
      const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 0;
      if (status === 429 || status === 402) throw new AssistantProviderError("quota");
      if (status === 408 || status === 504 || signal.aborted) throw new AssistantProviderError("timeout");
      throw new AssistantProviderError("unavailable", status === 500 || status === 502 || status === 503);
    }
  };
}
