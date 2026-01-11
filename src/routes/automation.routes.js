// src/routes/automation.routes.js
import express from 'express';
import AutomationRule from '../models/automation-rule.model.js';
import Project from '../models/project.model.js';
import Bot from '../models/bot.model.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * GET /api/projects/:projectId/automations
 * Получить список правил автоматизации проекта
 */
router.get('/api/projects/:projectId/automations', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;

		// Проверка доступа
		const project = await Project.findOne({ projectId, userId });
		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		const rules = await AutomationRule.find({ projectId })
			.sort({ createdAt: -1 });

		res.json({
			success: true,
			rules
		});

	} catch (error) {
		console.error('Ошибка получения правил:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения правил'
		});
	}
});

/**
 * GET /api/automations/:ruleId
 * Получить конкретное правило
 */
router.get('/api/automations/:ruleId', requireAuth, async (req, res) => {
	try {
		const { ruleId } = req.params;
		const userId = req.session.userId;

		const rule = await AutomationRule.findOne({ ruleId });
		if (!rule) {
			return res.status(404).json({
				success: false,
				error: 'Правило не найдено'
			});
		}

		// Проверка доступа через проект
		const project = await Project.findOne({
			projectId: rule.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому правилу'
			});
		}

		res.json({
			success: true,
			rule
		});

	} catch (error) {
		console.error('Ошибка получения правила:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения правила'
		});
	}
});

/**
 * POST /api/projects/:projectId/automations
 * Создать новое правило автоматизации
 */
router.post('/api/projects/:projectId/automations', requireAuth, async (req, res) => {
	try {
		const { projectId } = req.params;
		const userId = req.session.userId;
		const { name, description, botId, trigger, conditions, actions, isActive } = req.body;

		// Валидация
		if (!name || !trigger || !actions) {
			return res.status(400).json({
				success: false,
				error: 'Название, триггер и действия обязательны'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({ projectId, userId });
		if (!project) {
			return res.status(404).json({
				success: false,
				error: 'Проект не найден'
			});
		}

		// Если указан botId, проверяем что он принадлежит проекту
		if (botId) {
			const bot = await Bot.findOne({ botId, projectId });
			if (!bot) {
				return res.status(400).json({
					success: false,
					error: 'Указанный бот не найден в этом проекте'
				});
			}
		}

		const rule = await AutomationRule.create({
			ruleId: AutomationRule.generateRuleId(),
			projectId,
			botId: botId || null,
			name: name.trim(),
			description: description || '',
			trigger,
			conditions: conditions || [],
			actions: actions.map((action, index) => ({
				...action,
				order: action.order !== undefined ? action.order : index
			})),
			isActive: isActive !== undefined ? isActive : true
		});

		res.json({
			success: true,
			rule
		});

	} catch (error) {
		console.error('Ошибка создания правила:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка создания правила'
		});
	}
});

/**
 * PUT /api/automations/:ruleId
 * Обновить правило
 */
router.put('/api/automations/:ruleId', requireAuth, async (req, res) => {
	try {
		const { ruleId } = req.params;
		const userId = req.session.userId;
		const { name, description, trigger, conditions, actions, isActive } = req.body;

		const rule = await AutomationRule.findOne({ ruleId });
		if (!rule) {
			return res.status(404).json({
				success: false,
				error: 'Правило не найдено'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: rule.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому правилу'
			});
		}

		// Обновление
		if (name !== undefined) rule.name = name.trim();
		if (description !== undefined) rule.description = description;
		if (trigger !== undefined) rule.trigger = trigger;
		if (conditions !== undefined) rule.conditions = conditions;
		if (actions !== undefined) {
			rule.actions = actions.map((action, index) => ({
				...action,
				order: action.order !== undefined ? action.order : index
			}));
		}
		if (isActive !== undefined) rule.isActive = isActive;

		await rule.save();

		res.json({
			success: true,
			rule
		});

	} catch (error) {
		console.error('Ошибка обновления правила:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка обновления правила'
		});
	}
});

/**
 * DELETE /api/automations/:ruleId
 * Удалить правило
 */
router.delete('/api/automations/:ruleId', requireAuth, async (req, res) => {
	try {
		const { ruleId } = req.params;
		const userId = req.session.userId;

		const rule = await AutomationRule.findOne({ ruleId });
		if (!rule) {
			return res.status(404).json({
				success: false,
				error: 'Правило не найдено'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: rule.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому правилу'
			});
		}

		// Мягкое удаление
		rule.isActive = false;
		await rule.save();

		res.json({
			success: true,
			message: 'Правило удалено'
		});

	} catch (error) {
		console.error('Ошибка удаления правила:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка удаления правила'
		});
	}
});

/**
 * POST /api/automations/:ruleId/toggle
 * Включить/выключить правило
 */
router.post('/api/automations/:ruleId/toggle', requireAuth, async (req, res) => {
	try {
		const { ruleId } = req.params;
		const userId = req.session.userId;

		const rule = await AutomationRule.findOne({ ruleId });
		if (!rule) {
			return res.status(404).json({
				success: false,
				error: 'Правило не найдено'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: rule.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому правилу'
			});
		}

		rule.isActive = !rule.isActive;
		await rule.save();

		res.json({
			success: true,
			rule,
			message: rule.isActive ? 'Правило включено' : 'Правило выключено'
		});

	} catch (error) {
		console.error('Ошибка переключения правила:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка переключения правила'
		});
	}
});

/**
 * GET /api/automations/:ruleId/stats
 * Получить статистику правила
 */
router.get('/api/automations/:ruleId/stats', requireAuth, async (req, res) => {
	try {
		const { ruleId } = req.params;
		const userId = req.session.userId;

		const rule = await AutomationRule.findOne({ ruleId });
		if (!rule) {
			return res.status(404).json({
				success: false,
				error: 'Правило не найдено'
			});
		}

		// Проверка доступа
		const project = await Project.findOne({
			projectId: rule.projectId,
			userId
		});

		if (!project) {
			return res.status(403).json({
				success: false,
				error: 'Нет доступа к этому правилу'
			});
		}

		res.json({
			success: true,
			stats: rule.stats
		});

	} catch (error) {
		console.error('Ошибка получения статистики:', error);
		res.status(500).json({
			success: false,
			error: 'Ошибка получения статистики'
		});
	}
});

export default router;
