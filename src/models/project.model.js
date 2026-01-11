// src/models/project.model.js
import mongoose from 'mongoose';

/**
 * Модель проекта - контейнер для группировки ботов
 */
const projectSchema = new mongoose.Schema({
	projectId: {
		type: String,
		required: true,
		unique: true,
		index: true
	},
	userId: {
		type: String,
		required: true,
		index: true,
		ref: 'User'
	},
	name: {
		type: String,
		required: true,
		trim: true
	},
	description: {
		type: String,
		default: ''
	},
	isActive: {
		type: Boolean,
		default: true
	},
	settings: {
		timezone: {
			type: String,
			default: 'Europe/Moscow'
		},
		language: {
			type: String,
			default: 'ru'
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
projectSchema.index({ userId: 1, createdAt: -1 });
projectSchema.index({ isActive: 1 });

// Генерация уникального projectId
projectSchema.statics.generateProjectId = function() {
	return 'proj_' + Math.random().toString(36).substring(2, 15);
};

// Метод для получения всех ботов проекта
projectSchema.methods.getBots = async function() {
	const Bot = mongoose.model('Bot');
	return await Bot.find({ projectId: this.projectId, isActive: true });
};

// Middleware для обновления updatedAt
projectSchema.pre('save', function(next) {
	this.updatedAt = new Date();
	next();
});

const Project = mongoose.model('Project', projectSchema);

export default Project;
