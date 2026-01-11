// src/middleware/auth.middleware.js

/**
 * Middleware для проверки авторизации
 * Перенаправляет на страницу логина если пользователь не авторизован
 */
export function requireAuth(req, res, next) {
	if (!req.session || !req.session.userId) {
		// Для API запросов возвращаем JSON
		if (req.path.startsWith('/api/')) {
			return res.status(401).json({
				error: 'Unauthorized',
				message: 'Требуется авторизация'
			});
		}
		// Для веб-страниц редирект на логин
		return res.redirect('/login');
	}
	next();
}

/**
 * Middleware для проверки роли пользователя
 * @param {string} role - требуемая роль ('admin', 'manager', 'viewer')
 */
export function requireRole(role) {
	return (req, res, next) => {
		if (!req.session || !req.session.userId) {
			return res.status(401).json({
				error: 'Unauthorized',
				message: 'Не авторизован'
			});
		}

		// Admin имеет доступ ко всему
		if (req.session.role === 'admin') {
			return next();
		}

		// Проверка конкретной роли
		if (req.session.role !== role) {
			return res.status(403).json({
				error: 'Forbidden',
				message: 'Недостаточно прав для выполнения этого действия'
			});
		}

		next();
	};
}

/**
 * Middleware для добавления информации о пользователе в locals
 * Позволяет использовать user в EJS шаблонах
 */
export function attachUserToLocals(req, res, next) {
	if (req.session && req.session.userId) {
		res.locals.user = {
			userId: req.session.userId,
			telegramId: req.session.telegramId,
			username: req.session.username,
			firstName: req.session.firstName,
			lastName: req.session.lastName,
			role: req.session.role,
			isAuthenticated: true
		};
	} else {
		res.locals.user = {
			isAuthenticated: false
		};
	}
	next();
}
