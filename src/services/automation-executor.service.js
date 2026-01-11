// src/services/automation-executor.service.js
/**
 * AutomationExecutor - выполнение правил автоматизации
 * 
 * Отвечает за:
 * - Поиск подходящих правил по триггеру
 * - Проверку условий
 * - Выполнение действий последовательно
 */

import AutomationRule from '../models/automation-rule.model.js';
import Chat from '../models/chat.model.js';

class AutomationExecutor {
	/**
	 * Обработка события сообщения
	 */
	async processMessage(msg, botConfig) {
		try {
			const chatId = msg.chat.id;
			const text = msg.text || '';

			// Поиск правил для этого бота/проекта
			const rules = await AutomationRule.find({
				$or: [
					{ botId: botConfig.botId },
					{ botId: null, projectId: botConfig.projectId }
				],
				isActive: true
			});

			for (const rule of rules) {
				// Проверка триггера
				if (await this.checkTrigger(rule.trigger, msg, botConfig)) {
					// Проверка условий
					if (await this.checkConditions(rule.conditions, msg, botConfig)) {
						// Выполнение действий
						await this.executeActions(rule, msg, botConfig);
						
						// Обновление статистики
						await rule.incrementTrigger();
					}
				}
			}

		} catch (error) {
			console.error('Ошибка обработки автоматизации:', error);
		}
	}

	/**
	 * Проверка триггера
	 */
	async checkTrigger(trigger, msg, botConfig) {
		const text = (msg.text || '').toLowerCase();

		switch (trigger.type) {
			case 'command':
				// Проверка команды (например: /start)
				return text === trigger.value.toLowerCase();

			case 'keyword':
				// Проверка наличия ключевого слова
				return text.includes(trigger.value.toLowerCase());

			case 'new_user':
				// Проверка, первое ли это сообщение пользователя
				const chat = await Chat.findOne({
					chatId: msg.chat.id,
					botId: botConfig.botId
				});
				return chat && chat.metadata && chat.metadata.tags && chat.metadata.tags.includes('new_user');

			case 'message_count':
				// Проверка количества сообщений пользователя
				// Пока не реализовано
				return false;

			case 'schedule':
				// Расписание обрабатывается отдельно через cron
				return false;

			default:
				return false;
		}
	}

	/**
	 * Проверка условий
	 */
	async checkConditions(conditions, msg, botConfig) {
		// Если условий нет, правило срабатывает
		if (!conditions || conditions.length === 0) {
			return true;
		}

		const chat = await Chat.findOne({
			chatId: msg.chat.id,
			botId: botConfig.botId
		});

		if (!chat) return false;

		// Все условия должны выполняться (AND)
		for (const condition of conditions) {
			if (!await this.checkCondition(condition, msg, chat)) {
				return false;
			}
		}

		return true;
	}

	/**
	 * Проверка одного условия
	 */
	async checkCondition(condition, msg, chat) {
		const { field, operator, value } = condition;

		switch (field) {
			case 'user_tag':
				const tags = chat.metadata?.tags || [];
				if (operator === 'equals') {
					return tags.includes(value);
				} else if (operator === 'not_equals') {
					return !tags.includes(value);
				}
				break;

			case 'message_count':
				// Количество сообщений в чате
				// Пока упрощенная реализация
				return true;

			case 'last_message_date':
				// Дата последнего сообщения
				const daysDiff = Math.floor((Date.now() - chat.lastMessageAt) / (1000 * 60 * 60 * 24));
				if (operator === 'greater_than') {
					return daysDiff > parseInt(value);
				} else if (operator === 'less_than') {
					return daysDiff < parseInt(value);
				}
				break;

			case 'chat_active':
				if (operator === 'equals') {
					return chat.isActive === (value === 'true');
				}
				break;
		}

		return false;
	}

	/**
	 * Выполнение действий
	 */
	async executeActions(rule, msg, botConfig) {
		try {
			const chatId = msg.chat.id;
			const actions = rule.actions.sort((a, b) => a.order - b.order);

			// Получаем инстанс бота
			const botManager = (await import('./bot-manager.service.js')).default;
			const bot = botManager.getBotInstance(botConfig.botId);

			if (!bot) {
				console.error(`Бот ${botConfig.botId} не найден в BotManager`);
				await rule.incrementError();
				return;
			}

			for (const action of actions) {
				try {
					await this.executeAction(action, msg, botConfig, bot);
				} catch (error) {
					console.error(`Ошибка выполнения действия ${action.type}:`, error);
					await rule.incrementError();
				}
			}

			await rule.incrementSuccess();

		} catch (error) {
			console.error('Ошибка выполнения действий:', error);
			await rule.incrementError();
		}
	}

	/**
	 * Выполнение одного действия
	 */
	async executeAction(action, msg, botConfig, bot) {
		const chatId = msg.chat.id;
		const { type, config } = action;

		switch (type) {
			case 'send_message':
				// Отправка простого сообщения
				await bot.sendMessage(chatId, config.text || 'Сообщение не указано');
				break;

			case 'send_keyboard':
				// Отправка сообщения с клавиатурой
				const buttons = this.buildKeyboard(config.buttons || []);
				await bot.sendMessage(chatId, config.text || 'Выберите:', {
					reply_markup: {
						inline_keyboard: buttons
					}
				});
				break;

			case 'add_tag':
				// Добавление тега к чату
				await Chat.updateOne(
					{ chatId, botId: botConfig.botId },
					{ $addToSet: { 'metadata.tags': config.tag } }
				);
				console.log(`Добавлен тег "${config.tag}" к чату ${chatId}`);
				break;

			case 'remove_tag':
				// Удаление тега
				await Chat.updateOne(
					{ chatId, botId: botConfig.botId },
					{ $pull: { 'metadata.tags': config.tag } }
				);
				console.log(`Удален тег "${config.tag}" из чата ${chatId}`);
				break;

			case 'delay':
				// Задержка перед следующим действием
				const duration = parseInt(config.duration) || 1000;
				await new Promise(resolve => setTimeout(resolve, duration));
				break;

			case 'webhook':
				// Вызов внешнего webhook
				// В текущей упрощенной версии не реализовано
				console.log('Webhook action не реализован в текущей версии');
				break;

			default:
				console.warn(`Неизвестный тип действия: ${type}`);
		}
	}

	/**
	 * Построение клавиатуры из массива кнопок
	 */
	buildKeyboard(buttons) {
		// buttons: [{ text: 'Кнопка 1', callback_data: 'btn1' }, ...]
		// Группируем по 2 кнопки в ряд
		const keyboard = [];
		for (let i = 0; i < buttons.length; i += 2) {
			const row = [buttons[i]];
			if (buttons[i + 1]) {
				row.push(buttons[i + 1]);
			}
			keyboard.push(row);
		}
		return keyboard;
	}

	/**
	 * Обработка callback query (нажатие на кнопку)
	 */
	async processCallbackQuery(query, botConfig) {
		// В будущем можно добавить обработку нажатий на кнопки
		console.log('Callback query:', query.data);
	}
}

// Singleton
const automationExecutor = new AutomationExecutor();

export default automationExecutor;
