// src/services/socket.service.js
import Message from '../models/message.model.js';

class SocketService {
	constructor() {
		this.io = null;
		this.connectedUsers = new Map(); // chatId -> socketId
	}

	initialize(io) {
		this.io = io;
		this.setupEventHandlers();
		console.log('✅ Socket.IO сервис инициализирован');
	}

	setupEventHandlers() {
		if (!this.io) return;

		this.io.on('connection', (socket) => {
			console.log(`🔌 Пользователь подключился: ${socket.id}`);

		//Присоединение к комнате чата (упрощенная версия)
		socket.on('join', (data) => {
			const chatId = typeof data === 'object' ? data.chatId : data;
			const botId = typeof data === 'object' ? data.botId : null;
			
			if (chatId) {
				// Используем botId для изоляции чатов разных ботов
				const roomName = botId ? `chat_${chatId}_${botId}` : `chat_${chatId}`;
				socket.join(roomName);
				console.log(`🔗 Пользователь ${socket.id} присоединился к комнате ${roomName}`);
			}
		});

			// Пользователь присоединяется к чату (расширенная версия)
			socket.on('join_chat', (data) => {
				const { chatId } = data;
				if (chatId) {
					socket.join(`chat_${chatId}`);
					this.connectedUsers.set(chatId, socket.id);
					console.log(`👤 Пользователь ${socket.id} присоединился к чату ${chatId}`);

					// Уведомляем о подключении
					socket.emit('chat_joined', { chatId, message: 'Вы подключены к чату' });
				}
			});

			// Пользователь покидает чат
			socket.on('leave_chat', (data) => {
				const { chatId } = data;
				if (chatId) {
					socket.leave(`chat_${chatId}`);
					this.connectedUsers.delete(chatId);
					console.log(`👋 Пользователь ${socket.id} покинул чат ${chatId}`);
				}
			});

			// Отправка сообщения через WebSocket
			socket.on('send_message', async (data) => {
				try {
					const { chatId, text } = data;

					if (!chatId || !text) {
						socket.emit('message_error', { error: 'Недостаточно данных для отправки сообщения' });
						return;
					}

					// Здесь можно добавить логику отправки сообщения через Telegram API
					// Пока просто эмулируем отправку
					const messageData = {
						messageId: Date.now(),
						chatId: parseInt(chatId),
						userId: 0, // Системное сообщение
						text: text,
						isFromBot: true,
						createdAt: new Date()
					};

					// Сохраняем сообщение в базу данных
					const message = new Message(messageData);
					await message.save();

					// Отправляем сообщение всем подключенным к чату
					this.broadcastToChat(chatId, 'new_message', {
						message: messageData,
						success: true
					});

				} catch (error) {
					console.error('Ошибка отправки сообщения через WebSocket:', error);
					socket.emit('message_error', { error: 'Ошибка отправки сообщения' });
				}
			});

			// Запрос истории сообщений
			socket.on('get_message_history', async (data) => {
				try {
					const { chatId, limit = 50 } = data;

					if (!chatId) {
						socket.emit('history_error', { error: 'Не указан ID чата' });
						return;
					}

					const messages = await Message.find({ chatId: parseInt(chatId) })
						.sort({ createdAt: -1 })
						.limit(parseInt(limit));

					socket.emit('message_history', {
						chatId: parseInt(chatId),
						messages: messages.reverse() // Возвращаем в хронологическом порядке
					});

				} catch (error) {
					console.error('Ошибка получения истории сообщений:', error);
					socket.emit('history_error', { error: 'Ошибка получения истории сообщений' });
				}
			});

			// Отключение пользователя
			socket.on('disconnect', () => {
				console.log(`🔌 Пользователь отключился: ${socket.id}`);

				// Удаляем из списка подключенных пользователей
				for (const [chatId, socketId] of this.connectedUsers.entries()) {
					if (socketId === socket.id) {
						this.connectedUsers.delete(chatId);
						break;
					}
				}
			});
		});
	}

	// Отправка сообщения всем подключенным к чату
	broadcastToChat(chatId, event, data, botId = null) {
		if (!this.io) return;

		// Используем botId для изоляции
		const roomName = botId ? `chat_${chatId}_${botId}` : `chat_${chatId}`;
		this.io.to(roomName).emit(event, data);
		console.log(`📡 Сообщение отправлено в ${roomName}: ${event}`);
	}

	// Отправка нового сообщения в чат (сообщение уже сохранено в БД)
	async broadcastNewMessage(chatId, message) {
		if (!this.io) return;

		try {
			// Отправляем всем подключенным к чату (с учетом botId)
			this.broadcastToChat(chatId, 'new_message', {
				message: message,
				success: true
			}, message.botId);

			return message;
		} catch (error) {
			console.error('Ошибка отправки сообщения:', error);
			throw error;
		}
	}

	// Уведомление о статусе чата
	broadcastChatStatus(chatId, status) {
		if (!this.io) return;

		const payload = {
			chatId: parseInt(chatId),
			status
		};

		// Уведомляем участников конкретного чата
		this.broadcastToChat(chatId, 'chat_status_changed', payload);

		// Уведомляем всех администраторов/клиентов
		this.io.emit('chat_status_changed', payload);
	}

	// Глобальное обновление списка чатов
	broadcastChatListUpdate(update = {}) {
		if (!this.io) return;
		this.io.emit('chat_list_updated', update);
	}

	// Получение количества подключенных пользователей к чату
	getChatUserCount(chatId) {
		if (!this.io) return 0;

		const room = this.io.sockets.adapter.rooms.get(`chat_${chatId}`);
		return room ? room.size : 0;
	}

	// Получение списка всех подключенных пользователей
	getConnectedUsers() {
		return Array.from(this.connectedUsers.keys());
	}
}

export default new SocketService();
