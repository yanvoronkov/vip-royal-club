// scripts/migrate-to-multiproject.js
/**
 * Миграция существующих данных к мульти-проектной структуре
 * 
 * Этот скрипт:
 * 1. Создает проект по умолчанию
 * 2. Создает бота из текущего TELEGRAM_BOT_TOKEN
 * 3. Обновляет все чаты, добавляя projectId и botId
 * 4. Обновляет все сообщения, добавляя botId
 * 5. Инициализует метаданные чатов с пустым массивом тегов
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import TelegramBot from 'node-telegram-bot-api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Загрузка переменных окружения
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Импорт моделей
import Project from '../src/models/project.model.js';
import Bot from '../src/models/bot.model.js';
import Chat from '../src/models/chat.model.js';
import Message from '../src/models/message.model.js';

async function migrate() {
	try {
		console.log('🔄 Начало миграции данных к мульти-проектной структуре...\n');

		// Подключение к базе данных
		const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/royalq_salebot';
		await mongoose.connect(mongoUri);
		console.log('✅ Подключено к MongoDB:', mongoUri, '\n');

		// Проверка наличия проектов
		const existingProjects = await Project.countDocuments();
		if (existingProjects > 0) {
			console.log('⚠️  Обнаружены существующие проекты. Пропускаем создание проекта по умолчанию.');
			
			// Получаем первый проект
			const defaultProject = await Project.findOne().sort({ createdAt: 1 });
			const defaultBot = await Bot.findOne({ projectId: defaultProject.projectId }).sort({ createdAt: 1 });
			
			if (!defaultBot) {
				console.error('❌ Не найден бот для существующего проекта. Миграция прервана.');
				process.exit(1);
			}

			await updateChatsAndMessages(defaultProject, defaultBot);
			return;
		}

		// 1. Создание проекта по умолчанию
		console.log('📁 Создание проекта по умолчанию...');
		const defaultProject = await Project.create({
			projectId: Project.generateProjectId(),
			userId: 'system',
			name: 'Основной проект',
			description: 'Автоматически созданный проект для существующих данных',
			isActive: true,
			settings: {
				timezone: 'Europe/Moscow',
				language: 'ru'
			}
		});
		console.log('✅ Проект создан:', defaultProject.projectId, '\n');

		// 2. Создание бота из TELEGRAM_BOT_TOKEN
		console.log('🤖 Создание бота из TELEGRAM_BOT_TOKEN...');
		const botToken = process.env.TELEGRAM_BOT_TOKEN;
		
		if (!botToken) {
			console.error('❌ TELEGRAM_BOT_TOKEN не найден в переменных окружения');
			process.exit(1);
		}

		// Получаем информацию о боте через API
		let botInfo;
		try {
			const tempBot = new TelegramBot(botToken, { polling: false });
			botInfo = await tempBot.getMe();
			console.log('📊 Информация о боте получена:', botInfo.username);
		} catch (error) {
			console.error('❌ Ошибка получения информации о боте:', error.message);
			process.exit(1);
		}

		const defaultBot = new Bot({
			botId: Bot.generateBotId(),
			projectId: defaultProject.projectId,
			name: botInfo.first_name || 'Основной бот',
			apiToken: '', // Временно пустое значение
			username: botInfo.username,
			telegramBotId: botInfo.id,
			isActive: true,
			status: 'connected'
		});

		// Шифруем токен
		defaultBot.apiToken = defaultBot.encryptToken(botToken);
		await defaultBot.save();
		
		console.log('✅ Бот создан:', defaultBot.username, `(${defaultBot.botId})\n`);

		// 3 и 4. Обновление чатов и сообщений
		await updateChatsAndMessages(defaultProject, defaultBot);

	} catch (error) {
		console.error('❌ Ошибка миграции:', error);
		process.exit(1);
	} finally {
		await mongoose.disconnect();
		console.log('\n✅ Миграция завершена. Отключено от MongoDB.');
	}
}

async function updateChatsAndMessages(project, bot) {
	// 3. Обновление всех чатов
	console.log('💬 Обновление чатов...');
	const chatsToUpdate = await Chat.countDocuments({
		$or: [
			{ projectId: null },
			{ botId: null }
		]
	});

	if (chatsToUpdate === 0) {
		console.log('ℹ️  Все чаты уже обновлены');
	} else {
		const updateChatsResult = await Chat.updateMany(
			{
				$or: [
					{ projectId: null },
					{ botId: null }
				]
			},
			{
				$set: {
					projectId: project.projectId,
					botId: bot.botId,
					'metadata.tags': []
				}
			}
		);
		console.log(`✅ Обновлено чатов: ${updateChatsResult.modifiedCount} из ${chatsToUpdate}`);
	}

	// 4. Обновление всех сообщений
	console.log('\n📨 Обновление сообщений...');
	const messagesToUpdate = await Message.countDocuments({ botId: null });

	if (messagesToUpdate === 0) {
		console.log('ℹ️  Все сообщения уже обновлены');
	} else {
		const updateMessagesResult = await Message.updateMany(
			{ botId: null },
			{
				$set: {
					botId: bot.botId
				}
			}
		);
		console.log(`✅ Обновлено сообщений: ${updateMessagesResult.modifiedCount} из ${messagesToUpdate}`);
	}

	// Статистика
	console.log('\n📊 Итоговая статистика:');
	console.log('  - Проект:', project.name, `(${project.projectId})`);
	console.log('  - Бот:', bot.username || bot.name, `(${bot.botId})`);
	console.log('  - Чатов:', await Chat.countDocuments({ projectId: project.projectId }));
	console.log('  - Сообщений:', await Message.countDocuments({ botId: bot.botId }));
}

// Запуск миграции
migrate();
