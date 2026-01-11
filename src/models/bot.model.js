// src/models/bot.model.js
import mongoose from 'mongoose';
import crypto from 'crypto';

/**
 * Модель бота - представляет Telegram бота внутри проекта
 */
const botSchema = new mongoose.Schema({
	botId: {
		type: String,
		required: true,
		unique: true,
		index: true
	},
	projectId: {
		type: String,
		required: true,
		index: true,
		ref: 'Project'
	},
	name: {
		type: String,
		required: true,
		trim: true
	},
	apiToken: {
		type: String,
		required: true
		// Будет храниться в зашифрованном виде
	},
	username: {
		type: String,
		default: null
	},
	telegramBotId: {
		type: Number,
		default: null
	},
	isActive: {
		type: Boolean,
		default: true
	},
	status: {
		type: String,
		enum: ['connected', 'connecting', 'error', 'disconnected'],
		default: 'disconnected'
	},
	lastError: {
		type: String,
		default: null
	},
	lastConnectedAt: {
		type: Date,
		default: null
	},
	config: {
		welcomeMessage: {
			type: String,
			default: 'Добро пожаловать!'
		},
		autoReply: {
			type: Boolean,
			default: false
		}
	},
	stats: {
		totalChats: {
			type: Number,
			default: 0
		},
		totalMessages: {
			type: Number,
			default: 0
		}
	},
	createdAt: {
		type: Date,
		default: Date.now
	},
	updatedAt: {
		type: Date,
		default: Date.now
	}
}, {
	timestamps: true
});

// Индексы
botSchema.index({ projectId: 1, createdAt: -1 });
botSchema.index({ isActive: 1, status: 1 });
botSchema.index({ username: 1 });

// Генерация уникального botId
botSchema.statics.generateBotId = function() {
	return 'bot_' + Math.random().toString(36).substring(2, 15);
};

// Шифрование API токена
botSchema.methods.encryptToken = function(token) {
	const algorithm = 'aes-256-cbc';
	const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-key', 'salt', 32);
	const iv = crypto.randomBytes(16);
	
	const cipher = crypto.createCipheriv(algorithm, key, iv);
	let encrypted = cipher.update(token, 'utf8', 'hex');
	encrypted += cipher.final('hex');
	
	return iv.toString('hex') + ':' + encrypted;
};

// Расшифровка API токена
botSchema.methods.decryptToken = function() {
	const algorithm = 'aes-256-cbc';
	const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-key', 'salt', 32);
	
	const parts = this.apiToken.split(':');
	const iv = Buffer.from(parts.shift(), 'hex');
	const encrypted = parts.join(':');
	
	const decipher = crypto.createDecipheriv(algorithm, key, iv);
	let decrypted = decipher.update(encrypted, 'hex', 'utf8');
	decrypted += decipher.final('utf8');
	
	return decrypted;
};

// Middleware для обновления updatedAt
botSchema.pre('save', function(next) {
	this.updatedAt = new Date();
	next();
});

const Bot = mongoose.model('Bot', botSchema);

export default Bot;
