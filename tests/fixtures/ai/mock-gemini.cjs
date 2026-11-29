// Test process preload only. The application has no provider fixture switch.
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.hostname !== "generativelanguage.googleapis.com") return realFetch(input, init);
  if (!url.pathname.endsWith("/models/gemini-3.5-flash-lite:generateContent")) return new Response(null, { status: 400 });
  const request = JSON.parse(init?.body ?? (input instanceof Request ? await input.clone().text() : "{}"));
  const prompt = JSON.parse(request.contents?.[0]?.parts?.[0]?.text ?? "{}");
  if (request.tools?.length || Object.keys(prompt).some((key) => !["version", "contextId", "intent", "required", "cards"].includes(key))
      || !String(prompt.contextId).startsWith("synthetic-v1-")) {
    throw new Error("The adapter attempted to send unapproved context");
  }
  if (prompt.intent === "pollutant") return Response.json({ error: {
    code: 429, status: "RESOURCE_EXHAUSTED", message: "Synthetic quota response",
  } }, { status: 429 });
  const choice = {
    schemaVersion: 1, contextId: prompt.contextId, intent: prompt.intent,
    cardIds: prompt.intent === "limits" ? ["forged-source-card"] : [...prompt.required].reverse(),
    style: "steps",
  };
  return Response.json({ candidates: [{
    content: { role: "model", parts: [{ text: JSON.stringify(choice) }] }, finishReason: "STOP",
  }] });
};
