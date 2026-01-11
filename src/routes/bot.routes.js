// src/routes/bot.routes.js
import express from 'express';
import Bot from '../models/bot.model.js';
import Project from '../models/project.model.js';
import Chat from '../models/chat.model.js';
import Message from '../models/message.model.js';
import botManager from '../services/bot-manager.service.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import TelegramBot from 'node-telegram-bot-api';

const router = express.Router();

/**
 * GET /api/projects/:projectId/bots
 * Получить список ботов проекта
 */
router.get('/api/projects/:projectId/bots', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;

		// Проверка доступа к проекту
		const project = await Project.findOne({ projectId, userId });
		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		const bots = await Bot.find({ projectId }).sort({ createdAt: -1 });

		// Добавляем статус подключения
		const botsWithStatus = bots.map(bot => ({
			...bot.toObject(),
			isRunning: botManager.getBotInstance(bot.botId) !== null,
			// Не отдаем токен на клиент
			apiToken: undefined
		}));

		res.json({
			success: true,
			bots: botsWithStatus
		});

	} catch (error) {
		console.error('Ошибка получения ботов:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения ботов'
		});
	}
});

/**
 * GET /api/bots/:botId
 * Получить информацию о конкретном боте
 */
router.get('/api/bots/:botId', requireAuth, async (req, res) => {
	try {
		const { botId } = req.params;
		const userId = req.session.userId;

		const bot = await Bot.findOne({ botId });
		if (!bot) {
			return res.status(404).json({
				success: false,
				error: 'Бот не найден'
			});
		}

		// Проверка доступа через проект
		const project = await Project.findOne({
			projectId: bot.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому боту'
			});
		}

		res.json({
			success: true,
			bot: {
				...bot.toObject(),
				isRunning: botManager.getBotInstance(botId) !== null,
				apiToken: undefined
			}
		});

	} catch (error) {
		console.error('Ошибка получения бота:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения бота'
		});
	}
});

/**
 * POST /api/projects/:projectId/bots
 * Добавить нового бота в проект
 */
router.post('/api/projects/:projectId/bots', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;
		const { name, apiToken } = req.body;

		// Валидация
		if (!name || !apiToken) {
			return res.status(400).json({
				success: false,
				error: 'Название и API токен обязательны'
			});
		}

		// Проверка доступа к проекту
		const project = await Project.findOne({ projectId, userId });
		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		// Проверка валидности токена через Telegram API
		let botInfo;
		try {
			const tempBot = new TelegramBot(apiToken, { polling: false });
			botInfo = await tempBot.getMe();
		} catch (error) {
			return res.status(400).json({
				success: false,
				error: 'Неверный API токен бота'
			});
		}

		// Проверка, не добавлен ли уже этот бот
		const existingBot = await Bot.findOne({ telegramBotId: botInfo.id });
		if (existingBot) {
			return res.status(400).json({
				success: false,
				error: 'Этот бот уже добавлен в систему'
			});
		}

		// Создание бота
		const bot = new Bot({
			botId: Bot.generateBotId(),
			projectId,
			name: name.trim(),
			apiToken: '', // Временно
			username: botInfo.username,
			telegramBotId: botInfo.id,
			isActive: true,
			status: 'disconnected'
		});

		// Шифрование токена
		bot.apiToken = bot.encryptToken(apiToken);
		await bot.save();

		// Запуск бота
		const startResult = await botManager.startBot(bot.botId);

		res.json({
			success: true,
			bot: {
				...bot.toObject(),
				apiToken: undefined,
				isRunning: startResult.success
			},
			message: startResult.success ? 'Бот успешно добавлен и запущен' : 'Бот добавлен, но не удалось запустить'
		});

	} catch (error) {
		console.error('Ошибка добавления бота:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка добавления бота'
		});
	}
});

/**
 * PUT /api/bots/:botId
 * Обновить настройки бота
 */
router.put('/api/bots/:botId', requireAuth, async (req, res) => {
	try {
		const { botId } = req.params;
		const userId = req.session.userId;
		const { name, config, isActive } = req.body;

		const bot = await Bot.findOne({ botId });
		if (!bot) {
			return res.status(404).json({
				success: false,
				error: 'Бот не найден'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: bot.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому боту'
			});
		}

		// Обновление
		if (name !== undefined) bot.name = name.trim();
		if (config !== undefined) bot.config = { ...bot.config, ...config };
		if (isActive !== undefined) {
			bot.isActive = isActive;
			
			// Запуск/остановка бота
			if (isActive) {
				await botManager.startBot(botId);
			} else {
				await botManager.stopBot(botId);
			}
		}

		await bot.save();

		res.json({
			success: true,
			bot: {
				...bot.toObject(),
				apiToken: undefined,
				isRunning: botManager.getBotInstance(botId) !== null
			}
		});

	} catch (error) {
		console.error('Ошибка обновления бота:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка обновления бота'
		});
	}
});

/**
 * DELETE /api/bots/:botId
 * Удалить бота (полное удаление)
 */
router.delete('/api/bots/:botId', requireAuth, async (req, res) => {
	try {
		const { botId } = req.params;
		const userId = req.session.userId;

		const bot = await Bot.findOne({ botId });
		if (!bot) {
			return res.status(404).json({
				success: false,
				error: 'Бот не найден'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: bot.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому боту'
			});
		}

		// Остановка бота
		await botManager.stopBot(botId);

		// Удаляем все чаты бота
		await Chat.deleteMany({ botId });

		// Удаляем все сообщения бота
		await Message.deleteMany({ botId });

		// Полное удаление самого бота
		await Bot.deleteOne({ botId });

		res.json({
			success: true,
			message: 'Бот удален'
		});

	} catch (error) {
		console.error('Ошибка удаления бота:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка удаления бота'
		});
	}
});

/**
 * POST /api/bots/:botId/restart
 * Перезапустить бота
 */
router.post('/api/bots/:botId/restart', requireAuth, async (req, res) => {
	try {
		const { botId } = req.params;
		const userId = req.session.userId;

		const bot = await Bot.findOne({ botId });
		if (!bot) {
			return res.status(404).json({
				success: false,
				error: 'Бот не найден'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: bot.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому боту'
			});
		}

		const result = await botManager.restartBot(botId);

		res.json({
			success: result.success,
			message: result.success ? 'Бот перезапущен' : result.error
		});

	} catch (error) {
		console.error('Ошибка перезапуска бота:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка перезапуска бота'
		});
	}
});

/**
 * GET /api/bots/:botId/status
 * Получить статус бота
 */
router.get('/api/bots/:botId/status', requireAuth, async (req, res) => {
	try {
		const { botId } = req.params;

		const bot = await Bot.findOne({ botId });
		if (!bot) {
			return res.status(404).json({
				success: false,
				error: 'Бот не найден'
			});
		}

		const isRunning = botManager.getBotInstance(botId) !== null;

		res.json({
			success: true,
			status: {
				botId: bot.botId,
				name: bot.name,
				username: bot.username,
				isActive: bot.isActive,
				isRunning,
				status: bot.status,
				lastError: bot.lastError,
				lastConnectedAt: bot.lastConnectedAt,
				stats: bot.stats
			}
		});

	} catch (error) {
		console.error('Ошибка получения статуса бота:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения статуса'
		});
	}
});

export default router;
