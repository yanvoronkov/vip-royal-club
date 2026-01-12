// src/models/message.model.js
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
	messageId: {
		type: Number,
		required: true
	},
	chatId: {
		type: Number,
		required: true
	},
	userId: {
		type: Number,
		required: true
	},
	text: {
		type: String,
		default: ''
	},
	messageType: {
		type: String,
		enum: ['text', 'photo', 'document', 'sticker', 'voice', 'video', 'location', 'contact', 'system'],
		default: 'text'
	},
	isFromBot: {
		type: Boolean,
		default: false
	},
	isRead: {
		type: Boolean,
		default: false
	},
	replyToMessageId: {
		type: Number,
		default: null
	},
	botId: {
		type: String,
		index: true,
		ref: 'Bot',
		default: null
	},
	metadata: {
		type: mongoose.Schema.Types.Mixed,
		default: {}
	},
	// Поля для фото
	photoUrl: {
		type: String,
		default: null
	},
	photoFileId: {
		type: String,
		default: null
	},
	photoWidth: {
		type: Number,
		default: null
	},
	photoHeight: {
		type: Number,
		default: null
	},
	photoFileSize: {
		type: Number,
		default: null
	}
}, {
	timestamps: true
});

// Индексы для оптимизации запросов
messageSchema.index({ chatId: 1, createdAt: -1 });
messageSchema.index({ userId: 1, createdAt: -1 });
messageSchema.index({ messageId: 1 });
messageSchema.index({ isFromBot: 1, isRead: 1 });

const Message = mongoose.model('Message', messageSchema);

export default Message;
