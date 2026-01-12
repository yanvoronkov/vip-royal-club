// src/services/bot-manager.service.js
/**
 * BotManager - управление жизненным циклом всех Telegram ботов
 * 
 * Отвечает за:
 * - Инициализацию ботов из БД
 * - Запуск/остановку ботов
 * - Получение инстансов ботов
 * - Мониторинг статуса ботов
 */

import TelegramBot from 'node-telegram-bot-api';
import Bot from '../models/bot.model.js';
import Chat from '../models/chat.model.js';
import Message from '../models/message.model.js';
import socketService from './socket.service.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class BotManager {
	constructor() {
		this.bots = new Map(); // Map<botId, { instance: TelegramBot, config: Bot }>
		this.isInitialized = false;
	}

	/**
	 * Инициализация всех активных ботов из БД
	 */
	async initializeAllBots() {
		try {
			console.log('🤖 BotManager: Загрузка активных ботов из БД...');

			const activeBots = await Bot.find({ isActive: true });
			console.log(`📊 Найдено активных ботов: ${activeBots.length}`);

			for (const botConfig of activeBots) {
				await this.startBot(botConfig.botId);
			}

			this.isInitialized = true;
			console.log('✅ BotManager: Все боты инициализированы');
			return true;

		} catch (error) {
			console.error('❌ BotManager: Ошибка инициализации ботов:', error);
			return false;
		}
	}

	/**
	 * Запуск конкретного бота
	 */
	async startBot(botId) {
		try {
			// Проверка, не запущен ли уже
			if (this.bots.has(botId)) {
				console.log(`⚠️  Бот ${botId} уже запущен`);
				return { success: true, message: 'Бот уже запущен' };
			}

			// Получение конфигурации из БД
			const botConfig = await Bot.findOne({ botId });
			if (!botConfig) {
				throw new Error(`Бот ${botId} не найден в БД`);
			}

			if (!botConfig.isActive) {
				throw new Error(`Бот ${botId} деактивирован`);
			}

			// Расшифровка токена
			const token = botConfig.decryptToken();

			// Создание инстанса
			const botInstance = new TelegramBot(token, { polling: true });

			// Настройка обработчиков событий
			this.setupBotHandlers(botInstance, botConfig);

			// Сохранение в Map
			this.bots.set(botId, {
				instance: botInstance,
				config: botConfig
			});

			// Обновление статуса в БД
			botConfig.status = 'connected';
			botConfig.lastConnectedAt = new Date();
			botConfig.lastError = null;
			await botConfig.save();

			console.log(`✅ Бот запущен: ${botConfig.username || botConfig.name} (${botId})`);

			return { success: true, message: 'Бот успешно запущен' };

		} catch (error) {
			console.error(`❌ Ошибка запуска бота ${botId}:`, error);

			// Обновление статуса ошибки
			const botConfig = await Bot.findOne({ botId });
			if (botConfig) {
				botConfig.status = 'error';
				botConfig.lastError = error.message;
				await botConfig.save();
			}

			return { success: false, error: error.message };
		}
	}

	/**
	 * Остановка бота
	 */
	async stopBot(botId) {
		try {
			const bot = this.bots.get(botId);
			if (!bot) {
				return { success: false, error: 'Бот не найден или не запущен' };
			}

			// Остановка polling
			await bot.instance.stopPolling();

			// Удаление из Map
			this.bots.delete(botId);

			// Обновление статуса в БД
			const botConfig = await Bot.findOne({ botId });
			if (botConfig) {
				botConfig.status = 'disconnected';
				await botConfig.save();
			}

			console.log(`🛑 Бот остановлен: ${botId}`);
			return { success: true, message: 'Бот остановлен' };

		} catch (error) {
			console.error(`❌ Ошибка остановки бота ${botId}:`, error);
			return { success: false, error: error.message };
		}
	}

	/**
	 * Перезапуск бота
	 */
	async restartBot(botId) {
		await this.stopBot(botId);
		await new Promise(resolve => setTimeout(resolve, 1000)); // Пауза 1 сек
		return await this.startBot(botId);
	}

	/**
	 * Получение инстанса бота
	 */
	getBotInstance(botId) {
		const bot = this.bots.get(botId);
		return bot ? bot.instance : null;
	}

	/**
	 * Получение конфигурации бота
	 */
	getBotConfig(botId) {
		const bot = this.bots.get(botId);
		return bot ? bot.config : null;
	}

	/**
	 * Получение всех запущенных ботов
	 */
	getActiveBots() {
		return Array.from(this.bots.keys());
	}

	/**
	 * Настройка обработчиков событий для бота
	 */
	setupBotHandlers(botInstance, botConfig) {
		console.log(`🔌 Настройка обработчиков для бота ${botConfig.botId}`);

		// Обработчик команд
		botInstance.onText(/\/start/, (msg) => this.handleStartCommand(msg, botConfig));
		botInstance.onText(/\/help/, (msg) => this.handleHelpCommand(msg, botConfig));
		botInstance.onText(/\/login (.+)/, (msg, match) => this.handleLoginCommand(msg, match, botConfig));

		// Обработчик обычных сообщений
		botInstance.on('message', (msg) => {
			this.handleMessage(msg, botConfig);
		});

		// Обработчик фото
		botInstance.on('photo', (msg) => {
			this.handlePhoto(msg, botConfig);
		});

		// Обработчик изменения участников
		botInstance.on('chat_member', (update) => {
			this.handleChatMemberUpdate(update, botConfig);
		});

		// Обработчик ошибок
		botInstance.on('polling_error', (error) => {
			console.error(`❌ Polling error для бота ${botConfig.botId}:`, error.message);
		});
		botInstance.on('webhook_error', (error) => {
			console.error(`❌ Webhook error для бота ${botConfig.botId}:`, error.message);
		});
	}

	/**
	 * Обработчик команды /start
	 */
	async handleStartCommand(msg, botConfig) {
		try {
			const chatId = msg.chat.id;
			const user = msg.from;

			// Сохраняем/обновляем чат
			await this.saveOrUpdateChat(msg, botConfig);

			// Сохраняем сообщение
			await this.saveMessage({
				messageId: msg.message_id,
				chatId: chatId,
				userId: user.id,
				text: msg.text,
				messageType: 'text',
				isFromBot: false,
				botId: botConfig.botId,
				metadata: {
					originalMessage: msg,
					isCommand: true,
					command: '/start'
				}
			});

		} catch (error) {
			console.error('Ошибка обработки /start:', error);
		}
	}

	/**
	 * Обработчик команды /help
	 */
	async handleHelpCommand(msg, botConfig) {
		// Аналогично /start
		await this.handleStartCommand(msg, botConfig);
	}

	/**
	 * Обработчик команды /login
	 */
	async handleLoginCommand(msg, match, botConfig) {
		try {
			const chatId = msg.chat.id;
			const user = msg.from;
			const token = match[1];

			const AuthToken = (await import('../models/auth-token.model.js')).default;
			const User = (await import('../models/user.model.js')).default;

			if (token) {
				const authToken = await AuthToken.findOne({
					token: token.toUpperCase(),
					isUsed: false,
					expiresAt: { $gt: new Date() }
				});

				if (!authToken) {
					await this.getBotInstance(botConfig.botId).sendMessage(chatId,
						'❌ Неверный или истекший код.\n\nПолучите новый код на странице входа.'
					);
					return;
				}

				authToken.telegramId = user.id;
				authToken.username = user.username || null;
				authToken.firstName = user.first_name || null;
				authToken.lastName = user.last_name || null;
				authToken.isUsed = true;
				await authToken.save();

				let dbUser = await User.findOne({ telegramId: user.id });
				if (!dbUser) {
					const isFirstUser = await User.isFirstUser();
					dbUser = await User.create({
						userId: `tg_${user.id}`,
						telegramId: user.id,
						username: user.username,
						firstName: user.first_name,
						lastName: user.last_name,
						role: isFirstUser ? 'admin' : 'viewer',
						lastLoginAt: new Date()
					});
				} else {
					dbUser.lastLoginAt = new Date();
					await dbUser.save();
				}

				await this.getBotInstance(botConfig.botId).sendMessage(chatId,
					`✅ Авторизация успешна!\n\n` +
					`👤 ${dbUser.firstName || dbUser.username}\n` +
					`🎭 Роль: ${dbUser.role}\n\n` +
					`Можете вернуться на сайт - вы автоматически войдете в систему.`
				);
			} else {
				await this.getBotInstance(botConfig.botId).sendMessage(chatId,
					`🔐 *Авторизация в админ-панели*\n\n` +
					`1️⃣ Откройте страницу входа: ${process.env.APP_URL || 'http://localhost:3000'}/login\n` +
					`2️⃣ Скопируйте код авторизации\n` +
					`3️⃣ Отправьте мне команду:\n\`/login ВАШ_КОД\`\n\n` +
					`Пример: \`/login ABC123\``,
					{ parse_mode: 'Markdown' }
				);
			}
		} catch (error) {
			console.error('Ошибка обработки /login:', error);
		}
	}

	/**
	 * Обработчик обычных сообщений
	 */
	async handleMessage(msg, botConfig) {
		try {
			// Пропускаем команды (они обрабатываются отдельно)
			if (msg.text && msg.text.startsWith('/')) {
				return;
			}

			// Пропускаем фото (они обрабатываются в handlePhoto)
			if (msg.photo) {
				return;
			}

			const chatId = msg.chat.id;
			await this.saveOrUpdateChat(msg, botConfig);
			await this.saveMessage({
				messageId: msg.message_id,
				chatId: chatId,
				userId: msg.from.id,
				text: msg.text || '',
				messageType: this.getMessageType(msg),
				isFromBot: false,
				botId: botConfig.botId,
				metadata: { originalMessage: msg }
			});

			// Проверка правил автоматизации
			const automationExecutor = (await import('./automation-executor.service.js')).default;
			await automationExecutor.processMessage(msg, botConfig);

		} catch (error) {
			console.error('Ошибка обработки сообщения:', error);
		}
	}

	/**
	 * Обработчик фото
	 */
	async handlePhoto(msg, botConfig) {
		try {
			console.log('📸 Получено фото от пользователя:', msg.from.id);
			
			const chatId = msg.chat.id;
			await this.saveOrUpdateChat(msg, botConfig);
			
			// Получаем самое большое фото из массива
			const photos = msg.photo;
			const largestPhoto = photos[photos.length - 1];
			
			// Создаем уникальное имя файла
			const timestamp = Date.now();
			const fileName = `${timestamp}-${largestPhoto.file_id.substring(0, 10)}.jpg`;
			const uploadDir = path.join(__dirname, '../../uploads/photos');
			
			// Скачиваем файл через встроенный метод bot.downloadFile
			const bot = this.getBotInstance(botConfig.botId);
			const downloadedPath = await bot.downloadFile(largestPhoto.file_id, uploadDir);
			
			// Переименовываем файл
			const originalFileName = path.basename(downloadedPath);
			const filePath = path.join(uploadDir, fileName);
			fs.renameSync(downloadedPath, filePath);
			console.log('💾 Файл сохранен:', fileName);
			
			// URL для доступа к файлу
			const photoUrl = `/uploads/photos/${fileName}`;
			
			// Сохраняем сообщение в БД
			const savedMessage = await this.saveMessage({
				messageId: msg.message_id,
				chatId: chatId,
				userId: msg.from.id,
				text: msg.caption || '',
				messageType: 'photo',
				isFromBot: false,
				botId: botConfig.botId,
				photoUrl: photoUrl,
				photoFileId: largestPhoto.file_id,
				photoWidth: largestPhoto.width,
				photoHeight: largestPhoto.height,
				photoFileSize: largestPhoto.file_size,
				metadata: { originalMessage: msg }
			});
			
			// Отправляем через Socket.IO
			const socketService =(await import('./socket.service.js')).default;
			if (socketService) {
				await socketService.broadcastNewMessage(chatId, savedMessage, botConfig.botId);
			}
			
		} catch (error) {
			console.error('Ошибка обработки фото:', error);
		}
	}

	/**
	 * Обработчик изменения статуса участника
	 */
	async handleChatMemberUpdate(update, botConfig) {
		try {
			const chatId = update.chat.id;
			const newStatus = update.new_chat_member.status;

			const chat = await Chat.findOne({ chatId, botId: botConfig.botId });
			if (chat) {
				if (newStatus === 'kicked') {
					chat.isBlocked = true;
					chat.isActive = false;
				} else if (newStatus === 'member') {
					chat.isBlocked = false;
					chat.isActive = true;
				}
				await chat.save();
			}
		} catch (error) {
			console.error('Ошибка обновления статуса чата:', error);
		}
	}

	/**
	 * Сохранение/обновление чата
	 */
	async saveOrUpdateChat(msg, botConfig) {
		const chatId = msg.chat.id;
		const user = msg.from;

		// Проверяем существует ли чат до upsert
		const existingChat = await Chat.findOne({ chatId, botId: botConfig.botId });
		const isNewChat = !existingChat;

		const chat = await Chat.findOneAndUpdate(
			{ chatId, botId: botConfig.botId },
			{
				$set: {
					userId: user.id,
					username: user.username || null,
					firstName: user.first_name || null,
					lastName: user.last_name || null,
					projectId: botConfig.projectId,
					botId: botConfig.botId,
					lastMessageAt: new Date()
				},
				$setOnInsert: {
					chatId,
					isActive: true,
					'metadata.tags': []
				}
			},
			{ upsert: true, new: true }
		);

		// Если чат был только что создан, отправляем событие new_chat
		if (isNewChat && chat) {
			const socketService = (await import('./socket.service.js')).default;
			if (socketService) {
				await socketService.io.emit('new_chat', {
					chat: chat.toObject(),
					success: true
				});
				console.log(`📢 Новый чат создан: ${chatId} для проекта ${botConfig.projectId}`);
			}
		}

		return chat;
	}

	/**
	 * Сохранение сообщения
	 */
	async saveMessage(messageData) {
		const message = await Message.create(messageData);
		
		// Broadcast через Socket.IO
		await socketService.broadcastNewMessage(messageData.chatId, messageData);

		return message;
	}

	/**
	 * Определение типа сообщения
	 */
	getMessageType(msg) {
		if (msg.photo) return 'photo';
		if (msg.document) return 'document';
		if (msg.sticker) return 'sticker';
		if (msg.voice) return 'voice';
		if (msg.video) return 'video';
		if (msg.location) return 'location';
		if (msg.contact) return 'contact';
		return 'text';
	}

	/**
	 * Остановка всех ботов (при выключении приложения)
	 */
	async stopAllBots() {
		console.log('🛑 Остановка всех ботов...');
		const botIds = this.getActiveBots();
		
		for (const botId of botIds) {
			await this.stopBot(botId);
		}

		console.log('✅ Все боты остановлены');
	}
}

// Singleton инстанс
const botManager = new BotManager();

export default botManager;
