// src/routes/project.routes.js
import express from 'express';
import Project from '../models/project.model.js';
import Bot from '../models/bot.model.js';
import Chat from '../models/chat.model.js';
import Message from '../models/message.model.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * GET /api/projects
 * Получить список проектов текущего пользователя
 */
router.get('/api/projects', requireAuth, async (req, res) => {
	try {
		const userId = req.session.userId;

		const projects = await Project.find({ userId })
			.sort({ createdAt: -1 });

		// Получаем количество ботов для каждого проекта
		const projectsWithStats = await Promise.all(
			projects.map(async (project) => {
				const botsCount = await Bot.countDocuments({
					projectId: project.projectId,
					isActive: true
				});

				return {
					...project.toObject(),
					stats: {
						botsCount
					}
				};
			})
		);

		res.json({
			success: true,
			projects: projectsWithStats
		});

	} catch (error) {
		console.error('Ошибка получения проектов:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения проектов'
		});
	}
});

/**
 * GET /api/projects/:projectId
 * Получить информацию о конкретном проекте
 */
router.get('/api/projects/:projectId', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;

		const project = await Project.findOne({ projectId, userId });

		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		// Получаем ботов проекта
		const bots = await Bot.find({
			projectId: project.projectId,
			isActive: true
		});

		res.json({
			success: true,
			project: {
				...project.toObject(),
				bots
			}
		});

	} catch (error) {
		console.error('Ошибка получения проекта:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения проекта'
		});
	}
});

/**
 * POST /api/projects
 * Создать новый проект
 */
router.post('/api/projects', requireAuth, async (req, res) => {
	try {
		const userId = req.session.userId;
		const { name, description, settings } = req.body;

		// Валидация
		if (!name || name.trim().length === 0) {
			return res.status(400).json({
				success: false,
				error: 'Название проекта обязательно'
			});
		}

		const project = await Project.create({
			projectId: Project.generateProjectId(),
			userId,
			name: name.trim(),
			description: description || '',
			settings: settings || {},
			isActive: true
		});

		res.json({
			success: true,
			project
		});

	} catch (error) {
		console.error('Ошибка создания проекта:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка создания проекта'
		});
	}
});

/**
 * PUT /api/projects/:projectId
 * Обновить проект
 */
router.put('/api/projects/:projectId', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;
		const { name, description, settings, isActive } = req.body;

		const project = await Project.findOne({ projectId, userId });

		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		// Обновление полей
		if (name !== undefined) project.name = name.trim();
		if (description !== undefined) project.description = description;
		if (settings !== undefined) project.settings = { ...project.settings, ...settings };
		if (isActive !== undefined) project.isActive = isActive;

		await project.save();

		res.json({
			success: true,
			project
		});

	} catch (error) {
		console.error('Ошибка обновления проекта:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка обновления проекта'
		});
	}
});

/**
 * DELETE /api/projects/:projectId
 * Удалить проект (полное удаление)
 */
router.delete('/api/projects/:projectId', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;

		const project = await Project.findOne({ projectId, userId });

		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		// Полное удаление проекта и всех связанных данных
		const AutomationRule = (await import('../models/automation-rule.model.js')).default;
		const botManager = (await import('../services/bot-manager.service.js')).default;

		// Находим все боты проекта
		const bots = await Bot.find({ projectId });

		// Останавливаем и удаляем ботов
		for (const bot of bots) {
			await botManager.stopBot(bot.botId);
		}

		// Удаляем все боты проекта
		await Bot.deleteMany({ projectId });

		// Удаляем все чаты проекта
		await Chat.deleteMany({ projectId });

		// Удаляем все сообщения ботов этого проекта
		const botIds = bots.map(b => b.botId);
		await Message.deleteMany({ botId: { $in: botIds } });

		// Удаляем все правила автоматизации
		await AutomationRule.deleteMany({ projectId });

		// Удаляем сам проект
		await Project.deleteOne({ projectId });

		res.json({
			success: true,
			message: 'Проект удален'
		});

	} catch (error) {
		console.error('Ошибка удаления проекта:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка удаления проекта'
		});
	}
});

export default router;
