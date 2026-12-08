import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";

const provider = () => (process.env.AI_PROVIDER || "gemini").toLowerCase();

let claude, gemini;

/**
 * Streams a reply. Calls onText(chunk) for each piece and returns the full text.
 * history = [{ role: "user" | "assistant", content: string }]
 */
export async function streamReply({ system, history, onText }) {
  let full = "";

  if (provider() === "claude") {
    claude ??= new Anthropic();
    const stream = claude.messages.stream({
      model: process.env.CLAUDE_MODEL || "claude-sonnet-5-5",
      max_tokens: 600,
      system,
      messages: history,
    });
    stream.on("text", (t) => {
      full += t;
      onText(t);
    });
    await stream.finalMessage();
    return full;
  }

  // Gemini (free tier)
  gemini ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const contents = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  const stream = await gemini.models.generateContentStream({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    contents,
    config: { systemInstruction: system, maxOutputTokens: 600 },
  });
  for await (const chunk of stream) {
    const t = chunk.text || "";
    if (t) {
      full += t;
      onText(t);
    }
  }
  return full;
}
