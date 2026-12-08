import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";
import Chat from "../models/Chat.js";
import { personas, publicPersonas } from "../personas.js";

const router = Router();
const AI_PROVIDER = (process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : "anthropic")).toLowerCase();
const requestedGeminiModel = process.env.GEMINI_MODEL;
const geminiModel =
  requestedGeminiModel === "gemini-2.5-flash"
    ? "gemini-3.5-flash-lite"
    : requestedGeminiModel || "gemini-3.5-flash-lite";
const MODEL =
  AI_PROVIDER === "gemini"
    ? geminiModel
    : process.env.CLAUDE_MODEL || "claude-3-5-sonnet-latest";

if (AI_PROVIDER === "gemini" && requestedGeminiModel === "gemini-2.5-flash") {
  console.warn("GEMINI_MODEL gemini-2.5-flash is retired; using gemini-3.5-flash-lite instead.");
}

async function streamGeminiReply(history, systemPrompt, onText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing from server/.env");

  const url = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:streamGenerateContent`
  );
  url.searchParams.set("alt", "sse");
  url.searchParams.set("key", apiKey);

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: history.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      })),
      generationConfig: { maxOutputTokens: 600 },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gemini API returned ${response.status}: ${details}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const consumeLine = (line) => {
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;
    const chunk = JSON.parse(data);
    if (chunk.error) throw new Error(chunk.error.message || "Gemini API error");
    const text = chunk.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
    if (text) onText(text);
  };

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    lines.forEach(consumeLine);
    if (done) break;
  }
  if (buffer) consumeLine(buffer);
}

// List personas
router.get("/personas", (req, res) => res.json(publicPersonas()));

// List chats (sidebar)
router.get("/chats", async (req, res) => {
  const chats = await Chat.find({}, "title persona updatedAt").sort({ updatedAt: -1 }).limit(50);
  res.json(chats);
});

// Get one chat
router.get("/chats/:id", async (req, res) => {
  const chat = await Chat.findById(req.params.id).catch(() => null);
  if (!chat) return res.status(404).json({ error: "Chat not found" });
  res.json(chat);
});

// Delete a chat
router.delete("/chats/:id", async (req, res) => {
  await Chat.findByIdAndDelete(req.params.id).catch(() => null);
  res.json({ ok: true });
});

// Send a message, stream the reply back as plain text
router.post("/chat", async (req, res) => {
  const { chatId, persona = "bestie", message } = req.body || {};
  if (!message || !message.trim()) return res.status(400).json({ error: "Say something bestie" });
  if (message.length > 2000) return res.status(400).json({ error: "Too long, tl;dr please" });

  const p = personas[persona] || personas.bestie;

  let chat = chatId ? await Chat.findById(chatId).catch(() => null) : null;
  if (!chat) chat = new Chat({ title: message.trim().slice(0, 40) });
  chat.persona = persona;
  chat.messages.push({ role: "user", content: message.trim(), persona });
  await chat.save();

  // Last 20 messages as context; must start with a user message
  let history = chat.messages.slice(-20).map((m) => ({ role: m.role, content: m.content }));
  while (history.length && history[0].role !== "user") history.shift();

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("X-Chat-Id", chat._id.toString());
  res.setHeader("Access-Control-Expose-Headers", "X-Chat-Id");
  res.flushHeaders();

  let reply = "";
  try {
    const onText = (text) => {
      reply += text;
      res.write(text);
    };

    if (AI_PROVIDER === "gemini") {
      await streamGeminiReply(history, p.system, onText);
    } else if (AI_PROVIDER === "anthropic") {
      const client = new Anthropic();
      const stream = client.messages.stream({
        model: MODEL,
        max_tokens: 600,
        system: p.system,
        messages: history,
      });
      stream.on("text", onText);
      await stream.finalMessage();
    } else {
      throw new Error(`Unsupported AI_PROVIDER: ${AI_PROVIDER}`);
    }

    chat.messages.push({ role: "assistant", content: reply, persona });
    await chat.save();
  } catch (err) {
    console.error(err.message);
    res.write("\n\n💀 bot crashed fr. try again?");
    chat.messages.pop(); // drop the unanswered user message so history stays valid
    await chat.save();
  }
  res.end();
});

export default router;
