# VibeBot ✨ — A Gen Z Chatbot (MERN Stack)

A funny, multi-persona chatbot for Gen Z. Pick a personality, chat with it, and all conversations are saved.

**Stack:** MongoDB · Express · React (Vite) · Node.js · Gemini API for the AI replies

## Personas
💅 Bestie · 🔥 Roast Master · 🧠 Brainrot Translator · 🥘 Desi Mom · 🐺 Sigma Coach · 📚 Exam Panic Buddy

## Features
- Switch personas anytime (each has its own system prompt)
- Streaming replies (text appears as it's generated)
- Chat history saved in MongoDB, with a sidebar to reopen or delete chats
- Mobile-friendly neon dark UI
- Safety rules built into every persona (funny, never cruel; drops the joke if the user seems upset)

## Folder structure
```
vibebot/
├── server/
│   ├── index.js          # Express app + MongoDB connection
│   ├── personas.js       # All persona prompts (add new ones here!)
│   ├── models/Chat.js    # Mongoose schema
│   └── routes/chat.js    # API routes + streaming
└── client/
    └── src/App.jsx, App.css, main.jsx
```

## Setup

You need Node 18+, MongoDB (local, or a free MongoDB Atlas cluster), and a Gemini API key.

**1. Backend**
```bash
cd server
npm install
cp .env.example .env     # add your GEMINI_API_KEY
npm run dev
```

**2. Frontend** (new terminal)
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173

The backend defaults to `mongodb://127.0.0.1:27017/vibebot` if `MONGO_URI` is omitted. Set `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` to use Claude instead.

## API
| Method | Route | What it does |
|--------|-------|--------------|
| GET | /api/personas | List personas |
| GET | /api/chats | List saved chats |
| GET | /api/chats/:id | Get one chat |
| DELETE | /api/chats/:id | Delete a chat |
| POST | /api/chat | Send message `{chatId, persona, message}`, streams reply |

## Add your own persona
Open `server/personas.js` and add a new entry, e.g. a "Hostel Warden" or "Placement Cell Bro". It shows up in the UI automatically.

## Ideas to make it stand out in your viva
- Add user login (JWT) so every student has private chats
- Add a "Rate this roast 🔥" button and store ratings in MongoDB
- Add a leaderboard of the most-used personas
- Add voice input using the browser Web Speech API
- Deploy: backend on Render, frontend on Vercel, database on MongoDB Atlas
