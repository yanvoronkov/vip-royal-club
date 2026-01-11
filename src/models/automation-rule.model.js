// src/models/automation-rule.model.js
import mongoose from 'mongoose';

/**
 * Модель правила автоматизации
 */
const automationRuleSchema = new mongoose.Schema({
	ruleId: {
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
	botId: {
		type: String,
		default: null, // null = применяется ко всем ботам проекта
		ref: 'Bot'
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
	// Триггер - что запускает правило
	trigger: {
		type: {
			type: String,
			enum: ['command', 'keyword', 'new_user', 'schedule', 'message_count'],
			required: true
		},
		value: {
			type: String,
			required: true
		},
		// Дополнительные настройки триггера
		options: {
			type: mongoose.Schema.Types.Mixed,
			default: {}
		}
	},
	// Условия (опционально)
	conditions: [{
		field: {
			type: String,
			enum: ['user_tag', 'message_count', 'last_message_date', 'chat_active'],
			required: true
		},
		operator: {
			type: String,
			enum: ['equals', 'not_equals', 'contains', 'greater_than', 'less_than'],
			required: true
		},
		value: {
			type: String,
			required: true
		}
	}],
	// Действия - что делать
	actions: [{
		order: {
			type: Number,
			required: true
		},
		type: {
			type: String,
			enum: ['send_message', 'send_keyboard', 'add_tag', 'remove_tag', 'delay', 'webhook'],
			required: true
		},
		config: {
			// Конфигурация зависит от типа действия
			// send_message: { text: String }
			// send_keyboard: { text: String, buttons: Array }
			// add_tag: { tag: String }
			// delay: { duration: Number }
			// webhook: { url: String, method: String }
			type: mongoose.Schema.Types.Mixed,
			required: true
		}
	}],
	// Статистика
	stats: {
		triggerCount: {
			type: Number,
			default: 0
		},
		lastTriggered: {
			type: Date,
			default: null
		},
		successCount: {
			type: Number,
			default: 0
		},
		errorCount: {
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
automationRuleSchema.index({ projectId: 1, isActive: 1 });
automationRuleSchema.index({ botId: 1, isActive: 1 });
automationRuleSchema.index({ 'trigger.type': 1 });

// Генерация уникального ruleId
automationRuleSchema.statics.generateRuleId = function() {
	return 'rule_' + Math.random().toString(36).substring(2, 15);
};

// Инкремент счетчика срабатываний
automationRuleSchema.methods.incrementTrigger = async function() {
	this.stats.triggerCount++;
	this.stats.lastTriggered = new Date();
	await this.save();
};

// Инкремент успешных выполнений
automationRuleSchema.methods.incrementSuccess = async function() {
	this.stats.successCount++;
	await this.save();
};

// Инкремент ошибок
automationRuleSchema.methods.incrementError = async function() {
	this.stats.errorCount++;
	await this.save();
};

const AutomationRule = mongoose.model('AutomationRule', automationRuleSchema);

export default AutomationRule;
