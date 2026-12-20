interface OpenAIParams {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
}

export async function generateWithOpenAI(params: OpenAIParams): Promise<{
  json: unknown;
  promptTokens: number;
  completionTokens: number;
}> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
    },
    signal: AbortSignal.timeout(8500),
    body: JSON.stringify({
      model: params.model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }

  const payload = await res.json();
  const rawText = payload?.choices?.[0]?.message?.content ?? "{}";
  const usage = payload?.usage ?? {};
  return {
    json: JSON.parse(rawText),
    promptTokens: Number(usage.prompt_tokens ?? 0),
    completionTokens: Number(usage.completion_tokens ?? 0),
  };
}
