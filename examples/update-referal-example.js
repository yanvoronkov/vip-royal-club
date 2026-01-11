// examples/update-referal-example.js
// Простой пример обновления данных реферала через API

import axios from 'axios';

// Настройки
const API_URL = 'http://localhost:3000';
const API_KEY = 'your_api_secret_key_here'; // Замените на ваш API ключ

// Создаем клиент axios с настроенными заголовками
const api = axios.create({
	baseURL: API_URL,
	headers: {
		'Content-Type': 'application/json',
		'x-api-key': API_KEY
	}
});

/**
 * Пример 1: Обновление referer_id
 */
async function updateRefererId() {
	console.log('\n📝 Пример 1: Обновление referer_id');
	console.log('='.repeat(50));

	const referalId = 'user123'; // ID реферала для обновления
	const newRefererId = 'new_parent_456'; // Новый ID родителя

	try {
		const response = await api.put(`/api/referals/${referalId}`, {
			referer_id: newRefererId
		});

		console.log('✅ Успешно обновлено!');
		console.log('Данные:', response.data.data);
	} catch (error) {
		console.error('❌ Ошибка:', error.response?.data || error.message);
	}
}

/**
 * Пример 2: Обновление referer_nickname
 */
async function updateRefererNickname() {
	console.log('\n📝 Пример 2: Обновление referer_nickname');
	console.log('='.repeat(50));

	const referalId = 'user123';
	const newRefererNickname = 'parent_nickname_updated';

	try {
		const response = await api.put(`/api/referals/${referalId}`, {
			referer_nickname: newRefererNickname
		});

		console.log('✅ Успешно обновлено!');
		console.log('Данные:', response.data.data);
	} catch (error) {
		console.error('❌ Ошибка:', error.response?.data || error.message);
	}
}

/**
 * Пример 3: Обновление нескольких полей одновременно
 */
async function updateMultipleFields() {
	console.log('\n📝 Пример 3: Обновление нескольких полей');
	console.log('='.repeat(50));

	const referalId = 'user123';
	const updates = {
		referer_id: 'updated_parent_789',
		referer_nickname: 'updated_parent_nick',
		referal_name: 'Updated User Name',
		channel_activity: 'Активен'
	};

	try {
		const response = await api.put(`/api/referals/${referalId}`, updates);

		console.log('✅ Успешно обновлено!');
		console.log('Обновленные поля:');
		Object.entries(updates).forEach(([key, value]) => {
			console.log(`  ${key}: ${value}`);
		});
		console.log('\nПолные данные:', response.data.data);
	} catch (error) {
		console.error('❌ Ошибка:', error.response?.data || error.message);
	}
}

/**
 * Пример 4: Использование upsert (создание или обновление)
 */
async function upsertReferal() {
	console.log('\n📝 Пример 4: Upsert (создание или обновление)');
	console.log('='.repeat(50));

	const referalData = {
		referal_id: 'user_new_999',
		referer_id: 'parent_123',
		referer_nickname: 'parent_nick',
		referal_nickname: 'new_user_nick',
		referal_name: 'New User Name',
		channel_activity: 'Неактивен'
	};

	try {
		const response = await api.post('/api/referals/upsert', referalData);

		console.log('✅ Успешно создано/обновлено!');
		console.log('Данные:', response.data.data);
	} catch (error) {
		console.error('❌ Ошибка:', error.response?.data || error.message);
	}
}

/**
 * Пример 5: Получение данных реферала (проверка обновления)
 */
async function getReferalData() {
	console.log('\n📝 Пример 5: Получение данных реферала');
	console.log('='.repeat(50));

	const referalId = 'user123';

	try {
		const response = await api.get(`/api/referals/${referalId}`);

		if (response.data.status) {
			console.log('✅ Данные получены!');
			console.log('Реферал:', response.data.data);
		} else {
			console.log('❌ Реферал не найден');
		}
	} catch (error) {
		console.error('❌ Ошибка:', error.response?.data || error.message);
	}
}

/**
 * Пример 6: Массовое обновление рефералов
 */
async function batchUpdate() {
	console.log('\n📝 Пример 6: Массовое обновление');
	console.log('='.repeat(50));

	const updates = [
		{ referal_id: 'user1', referer_id: 'parent_A', referer_nickname: 'parent_nick_A' },
		{ referal_id: 'user2', referer_id: 'parent_B', referer_nickname: 'parent_nick_B' },
		{ referal_id: 'user3', referer_id: 'parent_C', referer_nickname: 'parent_nick_C' }
	];

	console.log(`Обновление ${updates.length} рефералов...`);

	let successCount = 0;
	let errorCount = 0;

	for (const update of updates) {
		try {
			await api.post('/api/referals/upsert', update);
			successCount++;
			console.log(`✅ Обновлен: ${update.referal_id}`);

			// Добавляем небольшую задержку между запросами
			await new Promise(resolve => setTimeout(resolve, 100));
		} catch (error) {
			errorCount++;
			console.error(`❌ Ошибка для ${update.referal_id}:`, error.response?.data?.message || error.message);
		}
	}

	console.log('\n📊 Результаты:');
	console.log(`  Успешно: ${successCount}`);
	console.log(`  Ошибок: ${errorCount}`);
}

/**
 * Запуск всех примеров
 */
async function runAllExamples() {
	console.log('\n🚀 Запуск примеров обновления рефералов через API');
	console.log('='.repeat(50));
	console.log(`API URL: ${API_URL}`);
	console.log(`API Key: ${API_KEY === 'your_api_secret_key_here' ? '❌ НЕ НАСТРОЕН!' : '✅ Настроен'}`);
	console.log('='.repeat(50));

	if (API_KEY === 'your_api_secret_key_here') {
		console.error('\n❌ ОШИБКА: API ключ не настроен!');
		console.log('Замените "your_api_secret_key_here" на ваш реальный API ключ');
		return;
	}

	try {
		// Раскомментируйте нужные примеры:

		// await updateRefererId();
		// await updateRefererNickname();
		// await updateMultipleFields();
		// await upsertReferal();
		// await getReferalData();
		// await batchUpdate();

		console.log('\n✅ Все примеры выполнены!');
	} catch (error) {
		console.error('\n❌ Критическая ошибка:', error.message);
	}
}

// Запуск
runAllExamples();

