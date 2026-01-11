// scripts/test-update-referal.js
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const API_SECRET_KEY = process.env.API_SECRET_KEY;

// Настройка axios с API ключом
const api = axios.create({
	baseURL: BASE_URL,
	headers: {
		'Content-Type': 'application/json',
		'x-api-key': API_SECRET_KEY
	}
});

/**
 * Тестовый скрипт для обновления данных реферала через API
 */
class ReferalUpdateTester {
	constructor() {
		this.testResults = {
			total: 0,
			passed: 0,
			failed: 0,
			tests: []
		};
	}

	/**
	 * Логирование результата теста
	 */
	logTest(testName, passed, message = '') {
		this.testResults.total++;
		if (passed) {
			this.testResults.passed++;
			console.log(`✅ ${testName}`);
		} else {
			this.testResults.failed++;
			console.log(`❌ ${testName}`);
		}
		if (message) {
			console.log(`   ${message}`);
		}
		this.testResults.tests.push({ testName, passed, message });
	}

	/**
	 * Создать тестового реферала
	 */
	async createTestReferal() {
		console.log('\n📝 Создание тестового реферала...');
		try {
			const testReferal = {
				referal_id: `test_${Date.now()}`,
				referer_id: 'test_parent',
				referal_nickname: 'test_nickname',
				referer_nickname: 'parent_nickname',
				referal_name: 'Test User',
				channel_activity: 'Неактивен',
				referral_link_url: 'https://example.com/ref/test',
				personal_channel_link: 'https://t.me/testchannel',
				utm: 'utm_source=test'
			};

			const response = await api.post('/api/referals/upsert', testReferal);
			
			if (response.status === 200 && response.data.data) {
				this.logTest('Создание тестового реферала', true, `Создан реферал: ${response.data.data.referal_id}`);
				return response.data.data;
			} else {
				this.logTest('Создание тестового реферала', false, 'Неожиданный ответ от сервера');
				return null;
			}
		} catch (error) {
			this.logTest('Создание тестового реферала', false, error.message);
			return null;
		}
	}

	/**
	 * Обновить referer_id реферала
	 */
	async updateRefererId(referalId, newRefererId) {
		console.log(`\n🔄 Обновление referer_id для ${referalId}...`);
		try {
			const updateData = {
				referer_id: newRefererId
			};

			const response = await api.put(`/api/referals/${referalId}`, updateData);
			
			if (response.status === 200 && response.data.data) {
				const updated = response.data.data;
				const success = updated.referer_id === newRefererId;
				this.logTest(
					'Обновление referer_id',
					success,
					success ? `Новый referer_id: ${updated.referer_id}` : 'referer_id не изменился'
				);
				return updated;
			} else {
				this.logTest('Обновление referer_id', false, 'Неожиданный ответ от сервера');
				return null;
			}
		} catch (error) {
			this.logTest('Обновление referer_id', false, error.message);
			return null;
		}
	}

	/**
	 * Обновить referer_nickname реферала
	 */
	async updateRefererNickname(referalId, newRefererNickname) {
		console.log(`\n🔄 Обновление referer_nickname для ${referalId}...`);
		try {
			const updateData = {
				referer_nickname: newRefererNickname
			};

			const response = await api.put(`/api/referals/${referalId}`, updateData);
			
			if (response.status === 200 && response.data.data) {
				const updated = response.data.data;
				const success = updated.referer_nickname === newRefererNickname;
				this.logTest(
					'Обновление referer_nickname',
					success,
					success ? `Новый referer_nickname: ${updated.referer_nickname}` : 'referer_nickname не изменился'
				);
				return updated;
			} else {
				this.logTest('Обновление referer_nickname', false, 'Неожиданный ответ от сервера');
				return null;
			}
		} catch (error) {
			this.logTest('Обновление referer_nickname', false, error.message);
			return null;
		}
	}

	/**
	 * Обновить несколько полей одновременно
	 */
	async updateMultipleFields(referalId, updateData) {
		console.log(`\n🔄 Обновление нескольких полей для ${referalId}...`);
		try {
			const response = await api.put(`/api/referals/${referalId}`, updateData);
			
			if (response.status === 200 && response.data.data) {
				const updated = response.data.data;
				let allFieldsUpdated = true;
				const updatedFields = [];

				// Проверяем, что все поля обновлены
				for (const [key, value] of Object.entries(updateData)) {
					if (updated[key] === value) {
						updatedFields.push(`${key}: ${value}`);
					} else {
						allFieldsUpdated = false;
					}
				}

				this.logTest(
					'Обновление нескольких полей',
					allFieldsUpdated,
					allFieldsUpdated ? `Обновлены поля: ${updatedFields.join(', ')}` : 'Не все поля обновлены'
				);
				return updated;
			} else {
				this.logTest('Обновление нескольких полей', false, 'Неожиданный ответ от сервера');
				return null;
			}
		} catch (error) {
			this.logTest('Обновление нескольких полей', false, error.message);
			return null;
		}
	}

	/**
	 * Проверить, что реферал обновлен (GET запрос)
	 */
	async verifyUpdate(referalId, expectedData) {
		console.log(`\n✔️  Проверка обновления для ${referalId}...`);
		try {
			const response = await api.get(`/api/referals/${referalId}`);
			
			if (response.status === 200 && response.data.status && response.data.data) {
				const referal = response.data.data;
				let allMatch = true;
				const mismatches = [];

				// Проверяем, что все ожидаемые поля совпадают
				for (const [key, value] of Object.entries(expectedData)) {
					if (referal[key] !== value) {
						allMatch = false;
						mismatches.push(`${key}: ожидалось "${value}", получено "${referal[key]}"`);
					}
				}

				this.logTest(
					'Проверка обновления через GET',
					allMatch,
					allMatch ? 'Все поля совпадают' : `Несовпадения: ${mismatches.join(', ')}`
				);
				return referal;
			} else {
				this.logTest('Проверка обновления через GET', false, 'Реферал не найден');
				return null;
			}
		} catch (error) {
			this.logTest('Проверка обновления через GET', false, error.message);
			return null;
		}
	}

	/**
	 * Удалить тестового реферала
	 */
	async deleteTestReferal(referalId) {
		console.log(`\n🗑️  Удаление тестового реферала ${referalId}...`);
		try {
			const response = await api.delete(`/api/referals/${referalId}`);
			
			if (response.status === 200) {
				this.logTest('Удаление тестового реферала', true, `Удален: ${referalId}`);
				return true;
			} else {
				this.logTest('Удаление тестового реферала', false, 'Неожиданный ответ от сервера');
				return false;
			}
		} catch (error) {
			this.logTest('Удаление тестового реферала', false, error.message);
			return false;
		}
	}

	/**
	 * Показать сводку результатов
	 */
	showSummary() {
		console.log('\n' + '='.repeat(60));
		console.log('📊 СВОДКА РЕЗУЛЬТАТОВ');
		console.log('='.repeat(60));
		console.log(`Всего тестов: ${this.testResults.total}`);
		console.log(`✅ Пройдено: ${this.testResults.passed}`);
		console.log(`❌ Провалено: ${this.testResults.failed}`);
		console.log(`📈 Успешность: ${((this.testResults.passed / this.testResults.total) * 100).toFixed(1)}%`);
		console.log('='.repeat(60) + '\n');

		if (this.testResults.failed > 0) {
			console.log('❌ Провалившиеся тесты:');
			this.testResults.tests
				.filter(test => !test.passed)
				.forEach(test => {
					console.log(`  - ${test.testName}: ${test.message}`);
				});
		}
	}

	/**
	 * Запустить все тесты
	 */
	async runAllTests() {
		console.log('🚀 Запуск тестирования API обновления рефералов');
		console.log('='.repeat(60));
		console.log(`API URL: ${BASE_URL}`);
		console.log(`API Key: ${API_SECRET_KEY ? '✅ Настроен' : '❌ Не настроен'}`);
		console.log('='.repeat(60));

		if (!API_SECRET_KEY) {
			console.error('❌ API_SECRET_KEY не настроен в .env файле');
			console.log('Добавьте в .env файл: API_SECRET_KEY=your_secret_key');
			return;
		}

		let testReferal = null;

		try {
			// Тест 1: Создание тестового реферала
			testReferal = await this.createTestReferal();
			if (!testReferal) {
				console.log('❌ Не удалось создать тестового реферала. Остановка тестов.');
				return;
			}

			// Тест 2: Обновление referer_id
			const newRefererId = 'updated_parent_' + Date.now();
			await this.updateRefererId(testReferal.referal_id, newRefererId);

			// Тест 3: Проверка обновления referer_id
			await this.verifyUpdate(testReferal.referal_id, { referer_id: newRefererId });

			// Тест 4: Обновление referer_nickname
			const newRefererNickname = 'updated_nickname_' + Date.now();
			await this.updateRefererNickname(testReferal.referal_id, newRefererNickname);

			// Тест 5: Проверка обновления referer_nickname
			await this.verifyUpdate(testReferal.referal_id, { referer_nickname: newRefererNickname });

			// Тест 6: Обновление нескольких полей одновременно
			const multipleUpdates = {
				referer_id: 'multi_parent_' + Date.now(),
				referer_nickname: 'multi_nickname_' + Date.now(),
				referal_name: 'Updated Test User',
				channel_activity: 'Активен'
			};
			await this.updateMultipleFields(testReferal.referal_id, multipleUpdates);

			// Тест 7: Проверка обновления нескольких полей
			await this.verifyUpdate(testReferal.referal_id, multipleUpdates);

			// Тест 8: Удаление тестового реферала
			await this.deleteTestReferal(testReferal.referal_id);

		} catch (error) {
			console.error('❌ Критическая ошибка во время тестирования:', error.message);
		} finally {
			// Показываем сводку результатов
			this.showSummary();
		}
	}
}

// Запуск тестирования
const tester = new ReferalUpdateTester();
tester.runAllTests().catch(error => {
	console.error('❌ Ошибка выполнения тестов:', error);
	process.exit(1);
});

