// src/app.js
import express from 'express';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import path from 'path';
import ejs from 'ejs';
import { fileURLToPath } from 'url';
import { URL } from 'url';

// *** ВАЖНО: Определите __filename и __dirname СРАЗУ ПОСЛЕ ИМПОРТОВ! ***
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import databaseConfig from './config/database.config.js';
import errorHandler from './utils/error-handler.js';
import { webRateLimit } from './middleware/rate-limiter.js';
import { monitorRequests, getStats } from './middleware/request-monitor.js';

import referalRoutes from './routes/referal.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import readonlyRoutes from './routes/readonly.routes.js';
import telegramRoutes from './routes/telegram.routes.js';
import authRoutes from './routes/auth.routes.js';
import projectRoutes from './routes/project.routes.js';
import botRoutes from './routes/bot.routes.js';
import automationRoutes from './routes/automation.routes.js';
import { attachUserToLocals } from './middleware/auth.middleware.js';

const app = express();

// Middleware
app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Сессии (должно быть ПЕРЕД роутами)
import session from 'express-session';
import MongoStore from 'connect-mongo';

app.use(session({
	secret: process.env.SESSION_SECRET || 'royalq-salebot-secret-change-in-production',
	resave: false,
	saveUninitialized: false,
	store: MongoStore.create({
		mongoUrl: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/royalq_salebot',
		ttl: 14 * 24 * 60 * 60, // 14 дней
		collectionName: 'sessions'
	}),
	cookie: {
		maxAge: 14 * 24 * 60 * 60 * 1000, // 14 дней
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production', // HTTPS только в продакшене
		sameSite: 'lax'
	}
}));

// Добавляем информацию о пользователе в res.locals для шаблонов
app.use(attachUserToLocals);

// Мониторинг запросов
app.use(monitorRequests);

// Глобальный rate limiting для веб-интерфейса
app.use(webRateLimit);

// Статические файлы
app.use(express.static(path.join(__dirname, '..', 'public'))); // Поднимаемся на уровень вверх // Теперь __dirname определен!
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'))); // Раздача загруженных файлов

// Шаблонизатор
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// res.renderToString
app.use(async (req, res, next) => {
	res.renderToString = (path, options) => {
		return new Promise((resolve, reject) => {
			res.render(path, options, (err, html) => {
				if (err) {
					reject(err);
				} else {
					resolve(html);
				}
			});
		});
	};
	next();
});

// Health check endpoint
app.get('/health', (req, res) => {
	res.status(200).json({
		status: 'OK',
		timestamp: new Date().toISOString(),
		uptime: process.uptime(),
		environment: process.env.NODE_ENV || 'development'
	});
});

// Статистика и мониторинг
app.get('/stats', getStats);

// Маршруты
app.use('/', authRoutes); // Auth routes (login, logout, callback)
app.use('/', referalRoutes);
app.use('/', paymentRoutes);
app.use('/', readonlyRoutes);
app.use('/', telegramRoutes);
app.use('/', projectRoutes); // Project API
app.use('/', botRoutes); // Bot API
app.use('/', automationRoutes); // Automation API

// Обработчик ошибок
app.use(errorHandler);

// Подключение к базе данных при запуске приложения
databaseConfig.connect()
	.then(() => {
		console.log('Database connection initialized.');
	})
	.catch(err => {
		console.error('Failed to initialize database connection:', err);
	});

export default app;