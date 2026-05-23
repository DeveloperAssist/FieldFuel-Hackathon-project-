// Thin Groq client (OpenAI-compatible REST). Server-side only.
// Key never reaches the browser — all calls go through /app/api routes.

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
// Vision-capable model (Llama 4 family supports image_url content on Groq).
const VISION_MODEL =
  process.env.GROQ_VISION_MODEL || "meta-llama/llama-4-scout-17b-16e-instruct";

export function hasGroq(): boolean {
  return Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.length > 10);
}

interface Msg {
  role: "system" | "user" | "assistant";
  content: string;
}

/** One-shot JSON completion. Returns parsed object or throws. */
export async function groqJSON<T>(messages: Msg[]): Promise<T> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.6,
      max_tokens: 1200,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Groq ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "{}";
  return JSON.parse(content) as T;
}

/**
 * One-shot JSON completion over an image (data URL) + text prompt.
 * Uses the vision model. Returns parsed object or throws.
 */
export async function groqVisionJSON<T>(
  system: string,
  userText: string,
  imageDataUrl: string
): Promise<T> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: [
            { type: "text", text: userText },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
      temperature: 0.3,
      max_tokens: 1100,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Groq vision ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "{}";
  return JSON.parse(content) as T;
}

export interface ToolCall {
  name: string;
  args: Record<string, unknown>;
}

/** Tool-aware chat. Returns the assistant's text + any tool calls it made. */
export async function groqChatTools(
  messages: Msg[],
  tools: unknown[]
): Promise<{ content: string; toolCalls: ToolCall[] }> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      tools,
      tool_choice: "auto",
      temperature: 0.6,
      max_tokens: 900,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Groq tools ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const msg = data?.choices?.[0]?.message ?? {};
  const toolCalls: ToolCall[] = (msg.tool_calls ?? [])
    .map((t: { function?: { name?: string; arguments?: string } }) => {
      try {
        return {
          name: t.function?.name ?? "",
          args: JSON.parse(t.function?.arguments ?? "{}"),
        };
      } catch {
        return null;
      }
    })
    .filter((x: ToolCall | null): x is ToolCall => x !== null && Boolean(x.name));

  return { content: typeof msg.content === "string" ? msg.content : "", toolCalls };
}

/** Streaming chat. Yields text deltas. */
export async function* groqStream(messages: Msg[]): AsyncGenerator<string> {
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 700,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`Groq stream ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return;
      try {
        const json = JSON.parse(payload);
        const delta = json?.choices?.[0]?.delta?.content;
        if (delta) yield delta as string;
      } catch {
        // ignore keep-alive / partial frames
      }
    }
  }
}
