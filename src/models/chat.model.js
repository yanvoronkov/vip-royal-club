// src/models/chat.model.js
import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
	chatId: {
		type: Number,
		required: true
	},
	userId: {
		type: Number,
		required: true
	},
	username: {
		type: String,
		default: null
	},
	firstName: {
		type: String,
		default: null
	},
	lastName: {
		type: String,
		default: null
	},
	isActive: {
		type: Boolean,
		default: true
	},
	lastMessageAt: {
		type: Date,
		default: Date.now
	},
	unreadCount: {
		type: Number,
		default: 0
	},
	isBlocked: {
		type: Boolean,
		default: false
	},
	projectId: {
		type: String,
		index: true,
		ref: 'Project',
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
		default: function() {
			return { tags: [] };
		}
	}
}, {
	timestamps: true
});

// Индексы для оптимизации запросов
chatSchema.index({ chatId: 1 });
chatSchema.index({ userId: 1 });
chatSchema.index({ isActive: 1, lastMessageAt: -1 });
chatSchema.index({ createdAt: -1 });

// Составной уникальный индекс - один пользователь может писать разным ботам
chatSchema.index({ chatId: 1, botId: 1 }, { unique: true });

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;
