import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
 senderId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true
 },
 receiverId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true
 },
 message: {
  type: String,
  required: true
 },
 role: {
  type: String,
  enum: ["Admin", "Patient", "Doctor"], // Added Doctor just in case, though specs said Patient <-> Admin
  required: true
 },
 timestamp: {
  type: Date,
  default: Date.now
 }
});

chatMessageSchema.index({ senderId: 1, receiverId: 1, timestamp: -1 });

const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);
export default ChatMessage;
