// src/server.js
import app from './app.js';
import * as http from 'http';
import { Server } from 'socket.io';
import botManager from './services/bot-manager.service.js';
import socketService from './services/socket.service.js';

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);

// Инициализация Socket.IO
const io = new Server(server, {
	cors: {
		origin: "*",
		methods: ["GET", "POST"]
	}
});

// Экспортируем io для использования в других модулях
app.set('io', io);

// Инициализируем Socket.IO сервис
socketService.initialize(io);

server.listen(PORT, '0.0.0.0', async () => {
	console.log(`Server listening on port ${PORT}`);

	// Инициализация всех активных ботов через BotManager
	try {
		const botsInitialized = await botManager.initializeAllBots();
		if (botsInitialized) {
			console.log('✅ Все боты успешно инициализированы');
		} else {
			console.log('⚠️  Ошибка инициализации ботов');
		}
	} catch (error) {
		console.error('❌ Ошибка инициализации ботов:', error);
	}
});

// Graceful shutdown - остановка всех ботов
process.on('SIGTERM', async () => {
	console.log('SIGTERM получен, остановка ботов...');
	await botManager.stopAllBots();
	process.exit(0);
});

process.on('SIGINT', async () => {
	console.log('SIGINT получен, остановка ботов...');
	await botManager.stopAllBots();
	process.exit(0);
});