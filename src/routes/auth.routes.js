// src/routes/auth.routes.js
import express from 'express';
import crypto from 'crypto';
import User from '../models/user.model.js';

const router = express.Router();

/**
 * Страница логина (bot-based авторизация)
 */
router.get('/login', async (req, res) => {
	// Если уже авторизован, редирект в dashboard
	if (req.session && req.session.userId) {
		return res.redirect('/dashboard/projects');
	}

	const AuthToken = (await import('../models/auth-token.model.js')).default;

	// Создаем новый токен для авторизации
	const token = AuthToken.generateToken();
	const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 минут

	await AuthToken.create({
		token,
		expiresAt
	});

	res.render('login-bot', {
		title: 'Вход в систему',
		token,
		botUsername: process.env.TELEGRAM_BOT_USERNAME || 'your_bot',
		appUrl: process.env.APP_URL || 'http://localhost:3000',
		error: req.query.error || null
	});
});

/**
 * Проверка статуса токена (polling endpoint)
 */
router.get('/auth/check-token/:token', async (req, res) => {
	try {
		const AuthToken = (await import('../models/auth-token.model.js')).default;
		const User = (await import('../models/user.model.js')).default;

		const authToken = await AuthToken.findOne({
			token: req.params.token.toUpperCase(),
			isUsed: true,
			expiresAt: { $gt: new Date() }
		});

		if (authToken && authToken.telegramId) {
			// Токен использован - создаем сессию
			const user = await User.findOne({ telegramId: authToken.telegramId });

			if (user) {
				req.session.userId = user.userId;
				req.session.telegramId = user.telegramId;
				req.session.username = user.username;
				req.session.firstName = user.firstName;
				req.session.lastName = user.lastName;
				req.session.role = user.role;

				return res.json({ authorized: true });
			}
		}

		res.json({ authorized: false });
	} catch (error) {
		console.error('Ошибка проверки токена:', error);
		res.json({ authorized: false });
	}
});


/**
 * Callback от Telegram авторизации
 */
router.get('/auth/telegram/callback', async (req, res) => {
	try {
		const { id, first_name, last_name, username, photo_url, auth_date, hash } = req.query;

		// 1. Проверка наличия всех необходимых данных
		if (!id || !auth_date || !hash) {
			console.error('Недостаточно данных для авторизации:', req.query);
			return res.redirect('/login?error=invalid_data');
		}

		// 2. Проверка подписи Telegram
		if (!verifyTelegramAuth(req.query)) {
			console.error('Неверная подпись Telegram');
			return res.redirect('/login?error=invalid_signature');
		}

		// 3. Проверка времени (не старше 1 часа)
		const authTime = parseInt(auth_date);
		const now = Math.floor(Date.now() / 1000);
		if (now - authTime > 3600) {
			console.error('Сессия истекла:', { authTime, now, diff: now - authTime });
			return res.redirect('/login?error=session_expired');
		}

		// 4. Найти или создать пользователя
		let user = await User.findOne({ telegramId: parseInt(id) });
		
		if (!user) {
			// Проверяем, первый ли это пользователь
			const isFirstUser = await User.isFirstUser();

			user = await User.create({
				userId: `tg_${id}`,
				telegramId: parseInt(id),
				username: username || null,
				firstName: first_name || null,
				lastName: last_name || null,
				photoUrl: photo_url || null,
				role: isFirstUser ? 'admin' : 'viewer', // Первый пользователь = admin
				lastLoginAt: new Date()
			});

			console.log(`Создан новый пользователь: ${user.userId}, роль: ${user.role}`);
		} else {
			// Обновляем данные существующего пользователя
			user.username = username || user.username;
			user.firstName = first_name || user.firstName;
			user.lastName = last_name || user.lastName;
			user.photoUrl = photo_url || user.photoUrl;
			user.lastLoginAt = new Date();
			await user.save();

			console.log(`Пользователь ${user.userId} авторизовался`);
		}

		// 5. Проверка активности пользователя
		if (!user.isActive) {
			console.warn(`Попытка входа деактивированного пользователя: ${user.userId}`);
			return res.redirect('/login?error=account_disabled');
		}

		// 6. Создать сессию
		req.session.userId = user.userId;
		req.session.telegramId = user.telegramId;
		req.session.username = user.username;
		req.session.firstName = user.firstName;
		req.session.lastName = user.lastName;
		req.session.role = user.role;

		// 7. Редирект в dashboard
		res.redirect('/dashboard/projects');

	} catch (error) {
		console.error('Ошибка при авторизации через Telegram:', error);
		res.redirect('/login?error=server_error');
	}
});

/**
 * Выход из системы
 */
router.get('/logout', (req, res) => {
	req.session.destroy((err) => {
		if (err) {
			console.error('Ошибка при выходе:', err);
		}
		res.redirect('/login');
	});
});

/**
 * Временный dashboard для тестирования (будет заменен позже)
 */
router.get('/dashboard/projects', (req, res) => {
	// Проверка авторизации
	if (!req.session || !req.session.userId) {
		return res.redirect('/login');
	}

	res.render('projects-list', {
		title: 'Мои проекты',
		user: {
			userId: req.session.userId,
			telegramId: req.session.telegramId,
			username: req.session.username,
			firstName: req.session.firstName,
			lastName: req.session.lastName,
			photoUrl: req.session.photoUrl || null,
			role: req.session.role
		}
	});
});

/**
 * Страница проекта (единый интерфейс)
 */
router.get('/dashboard/projects/:projectId', (req, res) => {
	if (!req.session || !req.session.userId) {
		return res.redirect('/login');
	}

	res.render('project-dashboard', {
		title: 'Проект',
		user: {
			userId: req.session.userId,
			telegramId: req.session.telegramId,
			username: req.session.username,
			firstName: req.session.firstName,
			lastName: req.session.lastName,
			photoUrl: req.session.photoUrl || null,
			role: req.session.role
		}
	});
});


/**
 * Проверка подписи Telegram
 * @param {Object} data - данные от Telegram
 * @returns {boolean}
 */
function verifyTelegramAuth(data) {
	const token = process.env.TELEGRAM_BOT_TOKEN;
	
	if (!token) {
		console.error('TELEGRAM_BOT_TOKEN не установлен');
		return false;
	}

	const secret = crypto.createHash('sha256')
		.update(token)
		.digest();

	const checkString = Object.keys(data)
		.filter(key => key !== 'hash')
		.sort()
		.map(key => `${key}=${data[key]}`)
		.join('\n');

	const hmac = crypto.createHmac('sha256', secret)
		.update(checkString)
		.digest('hex');

	return hmac === data.hash;
}

export default router;
