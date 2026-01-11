// src/controllers/chat.controller.js
import Chat from '../models/chat.model.js';
import Message from '../models/message.model.js';
import telegramService from '../services/telegram.service.js';
import botManager from '../services/bot-manager.service.js';
import socketService from '../services/socket.service.js';

class ChatController {
	// Получить список всех чатов
	async getChats(req, res) {
		try {
			const {
				page = 1,
				limit = 20,
				search = '',
				isActive = 'all',
				projectId
			} = req.query;

			const pageNumber = parseInt(page);
			const limitNumber = parseInt(limit);
			const skip = (pageNumber - 1) * limitNumber;

			let query = {};

			// Фильтр по проекту
			if (projectId) {
				query.projectId = projectId;
			}

			if (isActive !== 'all') {
				query.isActive = String(isActive) === 'true';
			}

			if (search) {
				query.$or = [
					{ firstName: { $regex: search, $options: 'i' } },
					{ lastName: { $regex: search, $options: 'i' } },
					{ username: { $regex: search, $options: 'i' } }
				];
			}

			const chats = await Chat.find(query)
				.sort({ lastMessageAt: -1 })
				.skip(skip)
				.limit(limitNumber);

			const total = await Chat.countDocuments(query);

			res.json({
				success: true,
				data: {
					chats,
					pagination: {
						page: pageNumber,
						limit: limitNumber,
						total,
						pages: Math.ceil(total / limitNumber)
					}
				}
			});
		} catch (error) {
			console.error('Ошибка получения чатов:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка получения списка чатов',
				error: error.message
			});
		}
	}

	// Получить конкретный чат
	async getChat(req, res) {
		try {
			const { chatId } = req.params;

			const chat = await Chat.findOne({ chatId: parseInt(chatId) });

			if (!chat) {
				return res.status(404).json({
					success: false,
					message: 'Чат не найден'
				});
			}

			res.json({
				success: true,
				data: chat
			});
		} catch (error) {
			console.error('Ошибка получения чата:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка получения чата',
				error: error.message
			});
		}
	}

	// Получить сообщения чата
	async getChatMessages(req, res) {
		try {
			const { chatId } = req.params;
			const { page = 1, limit = 50 } = req.query;
			const skip = (page - 1) * limit;


		// Фильтруем по chatId И botId для изоляции
		const query = { chatId: parseInt(chatId) };
		if (req.query.botId) {
			query.botId = req.query.botId;
		}

		const messages = await Message.find(query)
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(parseInt(limit));

		const total = await Message.countDocuments(query);

			// Отмечаем сообщения как прочитанные
			await telegramService.markMessagesAsRead(parseInt(chatId));

			res.json({
				success: true,
				data: {
					messages: messages.reverse(), // Возвращаем в хронологическом порядке
					pagination: {
						page: parseInt(page),
						limit: parseInt(limit),
						total,
						pages: Math.ceil(total / limit)
					}
				}
			});
		} catch (error) {
			console.error('Ошибка получения сообщений чата:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка получения сообщений',
				error: error.message
			});
		}
	}

	// Отправить сообщение в чат
	async sendMessage(req, res) {
		try {
			const { chatId } = req.params;
			const { text, parseMode = 'HTML' } = req.body;

			if (!text || !text.trim()) {
				return res.status(400).json({
					success: false,
					message: 'Текст сообщения не может быть пустым'
				});
			}

			const chat = await Chat.findOne({ chatId: parseInt(chatId) });

			if (!chat) {
				return res.status(404).json({
					success: false,
					message: 'Чат не найден'
				});
			}

			if (chat.isBlocked) {
				return res.status(400).json({
					success: false,
					message: 'Пользователь заблокировал бота. Отправка невозможна.'
				});
			}

			// Получаем инстанс бота через botManager
			const bot = botManager.getBotInstance(chat.botId);
			if (!bot) {
				return res.status(500).json({
					success: false,
					message: 'Бот не найден или не запущен'
				});
			}

			const sentMessage = await bot.sendMessage(
				parseInt(chatId),
				text,
				{ parse_mode: parseMode }
			);

			res.json({
				success: true,
				message: 'Сообщение отправлено',
				data: sentMessage
			});
		} catch (error) {
			console.error('Ошибка отправки сообщения:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка отправки сообщения',
				error: error.message
			});
		}
	}

	// Обновить статус чата
	async updateChatStatus(req, res) {
		try {
			const { chatId } = req.params;
			const { isActive, isBlocked } = req.body;

			const updateData = {};
			if (typeof isActive === 'boolean') updateData.isActive = isActive;
			if (typeof isBlocked === 'boolean') updateData.isBlocked = isBlocked;

			const chat = await Chat.findOneAndUpdate(
				{ chatId: parseInt(chatId) },
				updateData,
				{ new: true }
			);

			if (!chat) {
				return res.status(404).json({
					success: false,
					message: 'Чат не найден'
				});
			}

			socketService.broadcastChatListUpdate({
				action: 'updated',
				chat
			});

			socketService.broadcastChatStatus(chatId, {
				isActive: chat.isActive,
				isBlocked: chat.isBlocked,
				reason: 'manual_update'
			});

			res.json({
				success: true,
				message: 'Статус чата обновлен',
				data: chat
			});
		} catch (error) {
			console.error('Ошибка обновления статуса чата:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка обновления статуса чата',
				error: error.message
			});
		}
	}

	// Удалить чат и связанные сообщения
	async deleteChat(req, res) {
		try {
			const chatId = parseInt(req.params.chatId);

			if (isNaN(chatId)) {
				return res.status(400).json({
					success: false,
					message: 'Некорректный идентификатор чата'
				});
			}

			const chat = await Chat.findOneAndDelete({ chatId });

			if (!chat) {
				return res.status(404).json({
					success: false,
					message: 'Чат не найден'
				});
			}

			await Message.deleteMany({ chatId });

			socketService.broadcastChatListUpdate({
				action: 'deleted',
				chatId
			});

			res.json({
				success: true,
				message: 'Чат и его сообщения удалены',
				data: { chatId }
			});
		} catch (error) {
			console.error('Ошибка удаления чата:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка удаления чата',
				error: error.message
			});
		}
	}

	// Получить статистику чатов
	async getChatStats(req, res) {
		try {
			const totalChats = await Chat.countDocuments();
			const activeChats = await Chat.countDocuments({ isActive: true });
			const blockedChats = await Chat.countDocuments({ isBlocked: true });
			const unreadCount = await telegramService.getUnreadCount();

			// Статистика по дням
			const last7Days = new Date();
			last7Days.setDate(last7Days.getDate() - 7);

			const newChatsLastWeek = await Chat.countDocuments({
				createdAt: { $gte: last7Days }
			});

			const activeChatsLastWeek = await Chat.countDocuments({
				lastMessageAt: { $gte: last7Days },
				isActive: true
			});

			res.json({
				success: true,
				data: {
					totalChats,
					activeChats,
					blockedChats,
					unreadCount,
					newChatsLastWeek,
					activeChatsLastWeek
				}
			});
		} catch (error) {
			console.error('Ошибка получения статистики чатов:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка получения статистики',
				error: error.message
			});
		}
	}


	// Отправить сообщение через веб-интерфейс
	async sendMessageWeb(req, res) {
		try {
			const { chatId } = req.params;
			const { text, parseMode = 'HTML', projectId } = req.body;

			if (!text || !text.trim()) {
				return res.status(400).json({
					success: false,
					message: 'Текст сообщения не может быть пустым'
				});
			}

			// Ищем чат по chatId И projectId (если указан)
			const query = { chatId: parseInt(chatId) };
			if (projectId) {
				query.projectId = projectId;
			}
			
			const chat = await Chat.findOne(query);

			if (!chat) {
				return res.status(404).json({
					success: false,
					message: 'Чат не найден'
				});
			}

			if (chat.isBlocked) {
				return res.status(400).json({
					success: false,
					message: 'Пользователь заблокировал бота. Отправка невозможна.'
				});
			}

			// Получаем инстанс бота через botManager
			const bot = botManager.getBotInstance(chat.botId);
			if (!bot) {
				return res.status(500).json({
					success: false,
					message: 'Бот не найден или не запущен'
				});
			}

			const sentMessage = await bot.sendMessage(
				parseInt(chatId),
				text,
				{ parse_mode: parseMode }
			);

			// Сохраняем сообщение в БД
			const messageData = {
				messageId: sentMessage.message_id,
				chatId: parseInt(chatId),
				userId: chat.userId,
				text: text,
				messageType: 'text',
				isFromBot: true,
				botId: chat.botId,
				metadata: {}
			};

			const savedMessage = await Message.create(messageData);

			// Отправляем через Socket.IO
			await socketService.broadcastNewMessage(parseInt(chatId), savedMessage);

			res.json({
				success: true,
				message: 'Сообщение отправлено',
				data: sentMessage
			});
		} catch (error) {
			console.error('Ошибка отправки сообщения через веб:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка отправки сообщения',
				error: error.message
			});
		}
	}

	// Получить чаты проекта
	async getProjectChats(req, res) {
		try {
			const { projectId } = req.params;
			const {
				page = 1,
				limit = 20,
				search = '',
				isActive = 'all'
			} = req.query;

			const pageNumber = parseInt(page);
			const limitNumber = parseInt(limit);
			const skip = (pageNumber - 1) * limitNumber;

			let query = { projectId };

			if (isActive !== 'all') {
				query.isActive = String(isActive) === 'true';
			}

			if (search) {
				query.$or = [
					{ firstName: { $regex: search, $options: 'i' } },
					{ lastName: { $regex: search, $options: 'i' } },
					{ username: { $regex: search, $options: 'i' } }
				];
			}

			const chats = await Chat.find(query)
				.sort({ lastMessageAt: -1 })
				.skip(skip)
				.limit(limitNumber);

			const total = await Chat.countDocuments(query);

			res.json({
				success: true,
				data: {
					chats,
					pagination: {
						page: pageNumber,
						limit: limitNumber,
						total,
						pages: Math.ceil(total / limitNumber)
					}
				}
			});
		} catch (error) {
			console.error('Ошибка получения чатов проекта:', error);
			res.status(500).json({
				success: false,
				message: 'Ошибка получения списка чатов',
				error: error.message
			});
		}
	}

	// Получить единый интерфейс чатов
	async getUnifiedChatPage(req, res) {
		try {
			const { chatId } = req.params;
			const { search = '', isActive = 'all', projectId } = req.query;

			// Получаем чаты для боковой панели (все чаты, не только активные)
			let query = {};
			
			// Фильтр по проекту
			if (projectId) {
				query.projectId = projectId;
			}
			
			if (isActive !== 'all') {
				query.isActive = isActive === 'true';
			}

			const chats = await Chat.find(query)
				.sort({ lastMessageAt: -1 })
				.limit(100); // Увеличиваем лимит для загрузки больше чатов

			// Получаем статистику
			const statsQuery = projectId ? { projectId } : {};
			const stats = {
				totalChats: await Chat.countDocuments(statsQuery),
				activeChats: await Chat.countDocuments({ ...statsQuery, isActive: true }),
				unreadCount: await telegramService.getUnreadCount()
			};

			// Определяем чат, который нужно открыть по умолчанию
			let initialChatId = chatId ? parseInt(chatId) : null;
			if (!initialChatId && chats.length > 0) {
				initialChatId = chats[0].chatId;
			}

			// Получаем выбранный чат (сообщения загружаются через WebSocket)
			let selectedChat = null;

			if (initialChatId) {
				selectedChat = await Chat.findOne({ chatId: initialChatId });
				if (selectedChat) {
					// Отмечаем сообщения как прочитанные
					await telegramService.markMessagesAsRead(initialChatId);
				}
			}

			res.render('telegram-unified', {
				title: 'Telegram Чаты',
				chats,
				selectedChat,
				initialChatId,
				messages: [], // Сообщения загружаются через WebSocket
				stats,
				filters: {
					search,
					isActive
				},
				projectId: projectId || null
			});
		} catch (error) {
			console.error('Ошибка загрузки единого интерфейса чатов:', error);
			res.status(500).render('error', {
				title: 'Ошибка',
				message: 'Ошибка загрузки интерфейса чатов',
				error: error.message
			});
		}
	}

}

export default new ChatController();
