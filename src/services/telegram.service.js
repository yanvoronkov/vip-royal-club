// src/services/telegram.service.js
import TelegramBot from 'node-telegram-bot-api';
import Chat from '../models/chat.model.js';
import Message from '../models/message.model.js';
import socketService from './socket.service.js';

class TelegramService {
	constructor() {
		this.bot = null;
		this.isInitialized = false;
		this.welcomeMessage = `👋 Добро пожаловать в RoyalQ Salebot!

Я ваш персональный помощник для работы с реферальной программой.

🔹 Здесь вы можете:
• Отслеживать свои рефералы
• Получать уведомления о новых регистрациях
• Просматривать статистику доходов
• Получать поддержку 24/7

Напишите /help для получения списка доступных команд.

Готов помочь! 🚀`;
	}

	async initialize() {
		try {
			const token = process.env.TELEGRAM_BOT_TOKEN;

			if (!token) {
				console.warn('TELEGRAM_BOT_TOKEN не найден в переменных окружения');
				return false;
			}

			this.bot = new TelegramBot(token, { polling: true });
			this.isInitialized = true;

			this.setupEventHandlers();
			console.log('✅ Telegram бот успешно инициализирован');
			return true;
		} catch (error) {
			console.error('❌ Ошибка инициализации Telegram бота:', error);
			return false;
		}
	}

	setupEventHandlers() {
		if (!this.bot) return;

		// Обработчик команды /start
		this.bot.onText(/\/start/, async (msg) => {
			await this.handleStartCommand(msg);
		});

		// Обработчик команды /help
		this.bot.onText(/\/help/, async (msg) => {
			await this.handleHelpCommand(msg);
		});

		// Обработчик команды /login для авторизации в админ-панели
		this.bot.onText(/\/login(?:\s+(\S+))?/, async (msg, match) => {
			await this.handleLoginCommand(msg, match);
		});

		// Обработчик всех текстовых сообщений
		this.bot.on('message', async (msg) => {
			await this.handleMessage(msg);
		});

		// Изменения статуса пользователя (подписка/отписка/блокировка)
		this.bot.on('my_chat_member', async (update) => {
			await this.handleChatMemberUpdate(update);
		});

		// Обработчик ошибок
		this.bot.on('error', (error) => {
			console.error('Telegram Bot Error:', error);
		});

		// Обработчик polling ошибок
		this.bot.on('polling_error', (error) => {
			console.error('Telegram Bot Polling Error:', error);
		});
	}

	async handleStartCommand(msg) {
		try {
			const chatId = msg.chat.id;
			const user = msg.from;

			// Сохраняем или обновляем информацию о чате
			await this.saveOrUpdateChat(chatId, user);

			// Сохраняем команду /start как сообщение пользователя
			const commandMessage = {
				messageId: msg.message_id,
				chatId: chatId,
				userId: user.id,
				text: msg.text,
				messageType: 'text',
				isFromBot: false,
				metadata: {
					originalMessage: msg,
					isCommand: true,
					command: '/start'
				}
			};

			await this.saveMessage(commandMessage);
			await socketService.broadcastNewMessage(chatId, commandMessage);

			// Автоматические ответы на команды отключены

		} catch (error) {
			console.error('Ошибка обработки команды /start:', error);
		}
	}

	async handleHelpCommand(msg) {
		try {
			const chatId = msg.chat.id;
			const user = msg.from;

			// Сохраняем команду /help как сообщение пользователя
			const commandMessage = {
				messageId: msg.message_id,
				chatId: chatId,
				userId: user.id,
				text: msg.text,
				messageType: 'text',
				isFromBot: false,
				metadata: {
					originalMessage: msg,
					isCommand: true,
					command: '/help'
				}
			};

			await this.saveMessage(commandMessage);
			await socketService.broadcastNewMessage(chatId, commandMessage);

			// Автоматические ответы на команды отключены

		} catch (error) {
			console.error('Ошибка обработки команды /help:', error);
		}
	}

	async handleLoginCommand(msg, match) {
		try {
			const chatId = msg.chat.id;
			const user = msg.from;
			const token = match[1]; // Токен из команды /login TOKEN

			// Импортируем модели
			const AuthToken = (await import('../models/auth-token.model.js')).default;
			const User = (await import('../models/user.model.js')).default;

			if (token) {
				// Пользователь отправил токен - проверяем и авторизуем
				const authToken = await AuthToken.findOne({ 
					token: token.toUpperCase(),
					isUsed: false,
					expiresAt: { $gt: new Date() }
				});

				if (!authToken) {
					await this.bot.sendMessage(chatId, 
						'❌ Неверный или истекший код.\n\n' +
						'Получите новый код на странице входа.'
					);
					return;
				}

				// Обновляем токен данными пользователя
				authToken.telegramId = user.id;
				authToken.username = user.username || null;
				authToken.firstName = user.first_name || null;
				authToken.lastName = user.last_name || null;
				authToken.isUsed = true;
				await authToken.save();

				// Создаем/обновляем пользователя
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

				await this.bot.sendMessage(chatId,
					`✅ Авторизация успешна!\n\n` +
					`👤 ${dbUser.firstName || dbUser.username}\n` +
					`🎭 Роль: ${dbUser.role}\n\n` +
					`Можете вернуться на сайт - вы автоматически войдете в систему.`
				);

			} else {
				// Просто команда /login без токена - показываем инструкцию
				await this.bot.sendMessage(chatId,
					`🔐 *Авторизация в админ-панели*\n\n` +
					`1️⃣ Откройте страницу входа: ${process.env.APP_URL || 'http://localhost:3000'}/login\n` +
					`2️⃣ Скопируйте код авторизации\n` +
					`3️⃣ Отправьте мне команду:\n\`/login ВАШ_КОД\`\n\n` +
					`Пример: \`/login ABC123\``,
					{ parse_mode: 'Markdown' }
				);
			}

		} catch (error) {
			console.error('Ошибка обработки команды /login:', error);
			await this.bot.sendMessage(msg.chat.id, 
				'❌ Произошла ошибка при авторизации. Попробуйте позже.'
			);
		}
	}

	async handleMessage(msg) {
		try {
			const chatId = msg.chat.id;
			const user = msg.from;

			// Игнорируем сообщения от самого бота
			if (user.is_bot) {
				return;
			}

			// Сохраняем или обновляем информацию о чате
			await this.saveOrUpdateChat(chatId, user);

			// Сохраняем ВСЕ сообщения пользователя, включая команды
			const userMessage = {
				messageId: msg.message_id,
				chatId: chatId,
				userId: user.id,
				text: msg.text || '[Медиа сообщение]',
				messageType: this.getMessageType(msg),
				isFromBot: false,
				metadata: {
					originalMessage: msg,
					isCommand: msg.text && msg.text.startsWith('/')
				}
			};

			await this.saveMessage(userMessage);

			// Отправляем в реальном времени через WebSocket
			await socketService.broadcastNewMessage(chatId, userMessage);

			// Автоматические ответы отключены - сообщения только сохраняются

		} catch (error) {
			console.error('Ошибка обработки сообщения:', error);
		}
	}

	async saveOrUpdateChat(chatId, user) {
		try {
			const now = new Date();

			const result = await Chat.findOneAndUpdate(
				{ chatId: chatId },
				{
					chatId: chatId,
					userId: user.id,
					username: user.username || null,
					firstName: user.first_name || null,
					lastName: user.last_name || null,
					lastMessageAt: now,
					isActive: true,
					isBlocked: false
				},
				{
					upsert: true,
					new: true,
					setDefaultsOnInsert: true,
					rawResult: true
				}
			);

			const chat = result.value;
			const isNewChat = Boolean(result.lastErrorObject?.upserted);

			if (chat) {
				socketService.broadcastChatListUpdate({
					action: isNewChat ? 'created' : 'updated',
					chat
				});
			}

			return { chat, isNewChat };
		} catch (error) {
			console.error('Ошибка сохранения чата:', error);
			return { chat: null, isNewChat: false };
		}
	}

	async saveMessage(messageData) {
		try {
			const message = new Message(messageData);
			await message.save();
		} catch (error) {
			console.error('Ошибка сохранения сообщения:', error);
		}
	}

	async createSystemMessage(chatId, text, metadata = {}) {
		try {
			const messageData = {
				messageId: Date.now(),
				chatId: parseInt(chatId),
				userId: 0,
				text,
				messageType: 'system',
				isFromBot: true,
				metadata: {
					systemEvent: true,
					...metadata
				},
				createdAt: new Date()
			};

			await this.saveMessage(messageData);
			await socketService.broadcastNewMessage(chatId, messageData);
		} catch (error) {
			console.error('Ошибка создания системного сообщения:', error);
		}
	}

	async handleChatMemberUpdate(update) {
		try {
			const chatId = update?.chat?.id;
			const newStatus = update?.new_chat_member?.status;

			if (!chatId || !newStatus) {
				return;
			}

			if (['kicked', 'left'].includes(newStatus)) {
				const chat = await Chat.findOneAndUpdate(
					{ chatId: chatId },
					{
						isBlocked: true,
						isActive: false,
						lastMessageAt: new Date(),
						'metadata.blockReason': 'user_blocked',
						'metadata.blockedAt': new Date()
					},
					{ new: true }
				);

				if (chat) {
					await this.createSystemMessage(chatId, '🚫 Пользователь отключил бота. Чат заблокирован.', {
						systemEvent: 'blocked'
					});

					socketService.broadcastChatStatus(chatId, {
						isBlocked: true,
						isActive: false,
						reason: 'user_blocked'
					});

					socketService.broadcastChatListUpdate({
						action: 'updated',
						chat
					});
				}
			} else if (['member', 'administrator'].includes(newStatus)) {
				const chat = await Chat.findOneAndUpdate(
					{ chatId: chatId },
					{
						isBlocked: false,
						isActive: true,
						lastMessageAt: new Date(),
						'metadata.blockReason': null,
						'metadata.reactivatedAt': new Date()
					},
					{ new: true }
				);

				if (chat) {
					await this.createSystemMessage(chatId, '✅ Пользователь снова активировал бота.', {
						systemEvent: 'unblocked'
					});

					socketService.broadcastChatStatus(chatId, {
						isBlocked: false,
						isActive: true,
						reason: 'user_unblocked'
					});

					socketService.broadcastChatListUpdate({
						action: 'updated',
						chat
					});
				}
			}
		} catch (error) {
			console.error('Ошибка обработки статуса чата Telegram:', error);
		}
	}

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

	async sendMessage(chatId, text, options = {}) {
		try {
			if (!this.bot || !this.isInitialized) {
				throw new Error('Telegram бот не инициализирован');
			}

			const sentMessage = await this.bot.sendMessage(chatId, text, options);

			// Сохраняем отправленное сообщение
			const messageData = {
				messageId: sentMessage.message_id,
				chatId: chatId,
				userId: 0, // Системное сообщение
				text: text,
				isFromBot: true,
				metadata: { sentMessage }
			};

			await this.saveMessage(messageData);

			// Отправляем в реальном времени через WebSocket
			await socketService.broadcastNewMessage(chatId, messageData);

			return sentMessage;
		} catch (error) {
			console.error('Ошибка отправки сообщения:', error);
			throw error;
		}
	}

	async getActiveChats() {
		try {
			return await Chat.find({ isActive: true })
				.sort({ lastMessageAt: -1 })
				.limit(100);
		} catch (error) {
			console.error('Ошибка получения активных чатов:', error);
			return [];
		}
	}

	async getChatMessages(chatId, limit = 50) {
		try {
			return await Message.find({ chatId: chatId })
				.sort({ createdAt: -1 })
				.limit(limit);
		} catch (error) {
			console.error('Ошибка получения сообщений чата:', error);
			return [];
		}
	}

	async markMessagesAsRead(chatId) {
		try {
			await Message.updateMany(
				{ chatId: chatId, isFromBot: false, isRead: false },
				{ isRead: true }
			);

			await Chat.updateOne(
				{ chatId: chatId },
				{ unreadCount: 0 }
			);
		} catch (error) {
			console.error('Ошибка отметки сообщений как прочитанных:', error);
		}
	}

	async getUnreadCount() {
		try {
			const result = await Message.aggregate([
				{ $match: { isFromBot: false, isRead: false } },
				{ $group: { _id: '$chatId', count: { $sum: 1 } } },
				{ $count: 'totalUnread' }
			]);

			return result.length > 0 ? result[0].totalUnread : 0;
		} catch (error) {
			console.error('Ошибка подсчета непрочитанных сообщений:', error);
			return 0;
		}
	}
}

export default new TelegramService();
