import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    threadKey: { type: String, required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    memberName: { type: String, required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, enum: ['member', 'kurir', 'staf', 'admin'], required: true },
    body: { type: String, required: true, trim: true, maxlength: 1000 },
    isReadByOutlet: { type: Boolean, default: false },
    isReadByMember: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ChatMessage = mongoose.models.ChatMessage || mongoose.model('ChatMessage', chatMessageSchema);
