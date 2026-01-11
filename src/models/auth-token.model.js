// src/models/auth-token.model.js
import mongoose from 'mongoose';

/**
 * Одноразовые токены для авторизации через бота
 */
const authTokenSchema = new mongoose.Schema({
	token: {
		type: String,
		required: true,
		unique: true,
		index: true
	},
	telegramId: {
		type: Number,
		default: null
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
	photoUrl: {
		type: String,
		default: null
	},
	isUsed: {
		type: Boolean,
		default: false
	},
	expiresAt: {
		type: Date,
		required: true,
		index: true
	},
	createdAt: {
		type: Date,
		default: Date.now
	}
});

// Автоматическое удаление истекших токенов
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Статический метод для генерации токена
authTokenSchema.statics.generateToken = function() {
	return Math.random().toString(36).substring(2, 8).toUpperCase();
};

const AuthToken = mongoose.model('AuthToken', authTokenSchema);

export default AuthToken;
