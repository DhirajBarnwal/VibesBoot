import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    persona: String,
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    title: { type: String, default: "New vibe" },
    persona: { type: String, default: "bestie" },
    messages: [messageSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Chat", chatSchema);
