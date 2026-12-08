import { Router } from "express";
import Chat from "../models/Chat.js";
import { personas, publicPersonas } from "../personas.js";
import { streamReply } from "../ai.js";

const router = Router();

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

  try {
    const reply = await streamReply({
      system: p.system,
      history,
      onText: (t) => res.write(t),
    });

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
