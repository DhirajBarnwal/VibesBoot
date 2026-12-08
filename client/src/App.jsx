import { useEffect, useRef, useState } from "react";

const LOADING_LINES = [
  "cooking... 🍳",
  "lowkey thinking...",
  "consulting the group chat...",
  "buffering aura...",
  "manifesting a reply...",
];

export default function App() {
  const [personas, setPersonas] = useState([]);
  const [persona, setPersona] = useState("bestie");
  const [chats, setChats] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const endRef = useRef(null);

  const current = personas.find((p) => p.id === persona);

  useEffect(() => {
    fetch("/api/personas").then((r) => r.json()).then(setPersonas).catch(() => {});
    loadChats();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadChats = () =>
    fetch("/api/chats").then((r) => r.json()).then(setChats).catch(() => {});

  const openChat = async (id) => {
    const chat = await fetch(`/api/chats/${id}`).then((r) => r.json());
    setChatId(chat._id);
    setPersona(chat.persona);
    setMessages(chat.messages.map((m) => ({ role: m.role, content: m.content })));
    setMenuOpen(false);
  };

  const newChat = () => {
    setChatId(null);
    setMessages([]);
    setMenuOpen(false);
  };

  const deleteChat = async (e, id) => {
    e.stopPropagation();
    await fetch(`/api/chats/${id}`, { method: "DELETE" });
    if (id === chatId) newChat();
    loadChats();
  };

  const send = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setLoading(true);
    const loadingLine = LOADING_LINES[Math.floor(Math.random() * LOADING_LINES.length)];
    setMessages((m) => [...m, { role: "user", content: text }, { role: "assistant", content: loadingLine }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, persona, message: text }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Server error");
      }
      const newId = res.headers.get("X-Chat-Id");
      if (newId) setChatId(newId);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: reply }]);
      }
    } catch (err) {
      setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: `💀 ${err.message}` }]);
    }
    setLoading(false);
    loadChats();
  };

  return (
    <div className="app">
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <h1>VibeBot ✨</h1>
        <button className="new" onClick={newChat}>+ New chat</button>
        <div className="chat-list">
          {chats.map((c) => (
            <div key={c._id} className={`chat-item ${c._id === chatId ? "active" : ""}`} onClick={() => openChat(c._id)}>
              <span>{c.title}</span>
              <button onClick={(e) => deleteChat(e, c._id)} title="Delete">✕</button>
            </div>
          ))}
        </div>
      </aside>

      <main>
        <header>
          <button className="burger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
          <div>
            <strong>{current ? `${current.emoji} ${current.name}` : "VibeBot"}</strong>
            <small>{current?.tagline}</small>
          </div>
        </header>

        <div className="personas">
          {personas.map((p) => (
            <button key={p.id} className={p.id === persona ? "chip active" : "chip"} onClick={() => setPersona(p.id)}>
              {p.emoji} {p.name}
            </button>
          ))}
        </div>

        <div className="messages">
          {messages.length === 0 && (
            <div className="empty">
              <div className="big">{current?.emoji || "✨"}</div>
              <p>Pick a persona and start chatting.</p>
              <p className="hint">Try: “roast my sleep schedule” or “my exam is tomorrow”</p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>{m.content}</div>
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={send}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="spill the tea..."
            maxLength={2000}
          />
          <button disabled={loading}>Send</button>
        </form>
      </main>
    </div>
  );
}
