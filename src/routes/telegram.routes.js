// src/routes/telegram.routes.js
import express from 'express';
import chatController from '../controllers/chat.controller.js';
import { apiAuth, apiAuthWrite } from '../middleware/api-auth.js';
import { webRateLimit } from '../middleware/rate-limiter.js';

const router = express.Router();

// API маршруты (требуют аутентификации)
router.get('/api/chats', apiAuth, chatController.getChats);
router.get('/api/chats/stats', apiAuth, chatController.getChatStats);
router.get('/api/chats/:chatId', apiAuth, chatController.getChat);
router.get('/api/chats/:chatId/messages', apiAuth, chatController.getChatMessages);
router.post('/api/chats/:chatId/send', apiAuth, chatController.sendMessage);
router.patch('/api/chats/:chatId/status', apiAuth, chatController.updateChatStatus);
router.delete('/api/chats/:chatId', apiAuthWrite, chatController.deleteChat);

// API маршруты для чатов проекта
router.get('/api/projects/:projectId/chats', apiAuth, chatController.getProjectChats);

// Веб-интерфейс маршруты (с rate limiting)
router.get('/telegram', webRateLimit, chatController.getUnifiedChatPage); // Unified chat interface
router.get('/telegram/:chatId', webRateLimit, chatController.getUnifiedChatPage); // Unified chat interface with selected chat
router.post('/telegram/chats/:chatId/send', webRateLimit, chatController.sendMessageWeb);

// Новый упрощенный интерфейс чатов для проектов
router.get('/project-chat', webRateLimit, (req, res) => {
	res.render('project-chat', {
		title: 'Чаты проекта'
	});
});

// Веб-интерфейс API (без аутентификации, только rate limiting)
router.get('/telegram/api/chats', webRateLimit, chatController.getChats); // Получить список чатов
router.get('/telegram/api/chats/:chatId', webRateLimit, chatController.getChat); // Получить конкретный чат
router.patch('/telegram/api/chats/:chatId/status', webRateLimit, chatController.updateChatStatus); // Обновить статус
router.delete('/telegram/api/chats/:chatId', webRateLimit, chatController.deleteChat); // Удалить чат
router.get('/telegram/api/chats/:chatId/messages', webRateLimit, chatController.getChatMessages); // Получить сообщения чата

export default router;
