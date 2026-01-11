#!/usr/bin/env node

// scripts/test-telegram-bot.js
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import telegramService from '../src/services/telegram.service.js';
import Chat from '../src/models/chat.model.js';
import Message from '../src/models/message.model.js';

// Загружаем переменные окружения
dotenv.config();

async function testTelegramBot() {
	console.log('🤖 Тестирование Telegram бота...\n');

	try {
		// Подключение к базе данных
		console.log('📡 Подключение к базе данных...');
		await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/royalq_salebot');
		console.log('✅ База данных подключена\n');

		// Проверка токена
		if (!process.env.TELEGRAM_BOT_TOKEN) {
			console.log('❌ TELEGRAM_BOT_TOKEN не найден в переменных окружения');
			console.log('📝 Добавьте токен в .env файл или переменные окружения');
			console.log('🔗 Получите токен у @BotFather в Telegram\n');
			return;
		}

		console.log('🔑 Токен бота найден:', process.env.TELEGRAM_BOT_TOKEN.substring(0, 10) + '...\n');

		// Инициализация бота
		console.log('🚀 Инициализация Telegram бота...');
		const botInitialized = await telegramService.initialize();

		if (!botInitialized) {
			console.log('❌ Не удалось инициализировать бота');
			return;
		}

		console.log('✅ Telegram бот успешно инициализирован\n');

		// Тест получения информации о боте
		console.log('📊 Получение информации о боте...');
		try {
			const botInfo = await telegramService.bot.getMe();
			console.log('✅ Информация о боте:');
			console.log(`   Имя: ${botInfo.first_name}`);
			console.log(`   Username: @${botInfo.username}`);
			console.log(`   ID: ${botInfo.id}`);
			console.log(`   Может присоединяться к группам: ${botInfo.can_join_groups ? 'Да' : 'Нет'}`);
			console.log(`   Может читать сообщения: ${botInfo.can_read_all_group_messages ? 'Да' : 'Нет'}`);
			console.log(`   Поддерживает inline запросы: ${botInfo.supports_inline_queries ? 'Да' : 'Нет'}\n`);
		} catch (error) {
			console.log('❌ Ошибка получения информации о боте:', error.message);
		}

		// Тест работы с базой данных
		console.log('💾 Тестирование работы с базой данных...');

		// Создаем тестовый чат
		const testChat = {
			chatId: 123456789,
			userId: 123456789,
			username: 'test_user',
			firstName: 'Test',
			lastName: 'User',
			isActive: true
		};

		try {
			await Chat.findOneAndUpdate(
				{ chatId: testChat.chatId },
				testChat,
				{ upsert: true, new: true }
			);
			console.log('✅ Тестовый чат создан/обновлен');

			// Создаем тестовое сообщение
			const testMessage = {
				messageId: Date.now(),
				chatId: testChat.chatId,
				userId: testChat.userId,
				text: 'Тестовое сообщение',
				isFromBot: false
			};

			await Message.create(testMessage);
			console.log('✅ Тестовое сообщение создано');

			// Получаем статистику
			const totalChats = await Chat.countDocuments();
			const totalMessages = await Message.countDocuments();
			const unreadCount = await telegramService.getUnreadCount();

			console.log('📈 Статистика:');
			console.log(`   Всего чатов: ${totalChats}`);
			console.log(`   Всего сообщений: ${totalMessages}`);
			console.log(`   Непрочитанных сообщений: ${unreadCount}\n`);

		} catch (error) {
			console.log('❌ Ошибка работы с базой данных:', error.message);
		}

		// Тест отправки сообщения (если указан тестовый chat_id)
		const testChatId = process.env.TEST_CHAT_ID;
		if (testChatId) {
			console.log('📤 Тест отправки сообщения...');
			try {
				await telegramService.sendMessage(
					parseInt(testChatId),
					'🧪 Это тестовое сообщение от RoyalQ Salebot!\n\nБот успешно настроен и готов к работе! 🚀'
				);
				console.log('✅ Тестовое сообщение отправлено');
			} catch (error) {
				console.log('❌ Ошибка отправки тестового сообщения:', error.message);
			}
		} else {
			console.log('ℹ️ Для тестирования отправки сообщений добавьте TEST_CHAT_ID в .env файл');
		}

		console.log('\n🎉 Тестирование завершено!');
		console.log('\n📋 Следующие шаги:');
		console.log('1. Найдите вашего бота в Telegram по username');
		console.log('2. Отправьте команду /start');
		console.log('3. Проверьте веб-интерфейс по адресу: http://localhost:3000/telegram/chats');
		console.log('4. Убедитесь, что сообщения сохраняются в базе данных');

	} catch (error) {
		console.error('❌ Критическая ошибка:', error);
	} finally {
		// Закрываем соединения
		if (telegramService.bot) {
			telegramService.bot.stopPolling();
			console.log('\n🛑 Polling остановлен');
		}

		await mongoose.disconnect();
		console.log('📡 Соединение с базой данных закрыто');
		process.exit(0);
	}
}

// Запуск тестирования
testTelegramBot();
