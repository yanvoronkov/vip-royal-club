# RoyalQ Salebot - Система управления реферальной сетью

## 📋 Описание проекта

**RoyalQ Salebot** - это комплексное веб-приложение для управления реферальной сетью с встроенной системой чата через Telegram Bot. Приложение построено на Node.js с использованием Express.js, MongoDB, Socket.IO и Telegram Bot API. Предоставляет защищенный RESTful API и современный веб-интерфейс для визуализации реферального дерева и управления чатами.

### 🌟 Ключевые особенности

- **Telegram Bot интеграция** - полноценный чат-бот с автоматическим сохранением сообщений
- **Реальное время (Socket.IO)** - мгновенная синхронизация сообщений и уведомлений
- **Современный веб-интерфейс** с интерактивным деревом рефералов
- **Система безопасности** - API ключи, rate limiting, request monitoring
- **RESTful API** с защитой и мониторингом
- **Docker контейнеризация** - полная изоляция и легкое развертывание
- **Nginx reverse proxy** - SSL/TLS, балансировка нагрузки
- **Полноценная система тестирования** бэкэнда
- **Мониторинг в реальном времени** состояния сервера

## 🏗️ Архитектура приложения

### Общая структура

Приложение построено по принципу **MVC (Model-View-Controller)** архитектуры с разделением на слои и микросервисную архитектуру для Telegram бота:

```
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│   Frontend       │    │   Backend        │    │   Database       │
│   (EJS Views)    │◄──►│   (Express.js)   │◄──►│   (MongoDB)      │
│   Socket.IO      │    │   Socket.IO      │    │   Mongoose       │
│   CSS/JS         │    │   Controllers    │    │                  │
└──────────────────┘    │   Middleware     │    └──────────────────┘
                        │   Services       │
                        └──────────────────┘
                               ▲
                               │
                        ┌──────────────────┐
                        │  Telegram Bot    │
                        │  (node-telegram- │
                        │   bot-api)       │
                        └──────────────────┘
```

### Технологический стек

#### Backend
- **Node.js** (v20+) - среда выполнения JavaScript
- **Express.js** (v4.21.2) - веб-фреймворк
- **MongoDB** (v7.0) - NoSQL база данных
- **Mongoose** (v8.10.1) - ODM для MongoDB
- **Socket.IO** (v4.7.5) - реального времени WebSocket
- **node-telegram-bot-api** (v0.66.0) - интеграция с Telegram
- **EJS** (v3.1.10) - шаблонизатор
- **Axios** (v1.7.9) - HTTP клиент для внешних API
- **Morgan** (v1.10.0) - HTTP логирование
- **Dotenv** (v16.4.7) - управление переменными окружения

#### Frontend
- **EJS** - серверный рендеринг
- **Socket.IO Client** - клиент реального времени
- **Vanilla JavaScript** - клиентская логика
- **CSS3** - стилизация
- **HTML5** - разметка

#### DevOps
- **Docker** + **Docker Compose** - контейнеризация
- **Nginx** - reverse proxy и балансировщик нагрузки
- **PM2** - менеджер процессов (альтернатива Docker)
- **GitHub Actions** - CI/CD

#### Безопасность и мониторинг
- **API Authentication** - двухуровневая система ключей
- **Rate Limiting** - защита от DDoS и злоупотреблений
- **Request Monitoring** - анализ нагрузки и производительности

## 📁 Структура проекта

```
royalq-salebot/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions для деплоя
├── backups/                    # Резервные копии базы данных
├── config/
│   └── mongod-server.conf      # Конфигурация MongoDB
├── data/
│   └── mongodb/                # Данные MongoDB (Docker volume)
├── public/                     # Статические файлы
│   ├── css/
│   │   └── style.css          # Основные стили
│   ├── js/
│   │   └── script.js          # Клиентский JavaScript
│   └── test-websocket.html    # Тестовая страница WebSocket
├── scripts/                   # Скрипты для управления
│   ├── init-db.js            # Инициализация базы данных
│   ├── init-docker-data.js   # Инициализация для Docker
│   ├── clear-db.js           # Очистка базы данных
│   ├── backup-db.js          # Резервное копирование
│   ├── secure-backup.js      # Безопасное резервное копирование
│   ├── check-connection.js   # Проверка подключения
│   ├── test-backend.js       # Полное тестирование бэкэнда
│   ├── monitor-backend.js    # Мониторинг в реальном времени
│   ├── monitor-realtime.js   # Мониторинг реального времени
│   ├── quick-test.js         # Быстрая проверка
│   ├── test-telegram-bot.js  # Тестирование Telegram бота
│   ├── test-telegram-webapp.js # Тестирование веб-приложения Telegram
│   ├── test-api-security.js  # Тестирование безопасности API
│   ├── test-readonly-endpoint.js # Тестирование read-only endpoints
│   ├── test-duplicate-protection.js # Тестирование защиты от дубликатов
│   ├── check-unique-indexes.js # Проверка уникальных индексов
│   ├── clean-duplicates.js   # Очистка дубликатов
│   ├── analyze-load.js       # Анализ нагрузки
│   └── mongo-init.js         # Инициализация MongoDB для Docker
├── src/                       # Исходный код приложения
│   ├── app.js                 # Конфигурация Express приложения
│   ├── server.js              # Точка входа сервера (HTTP + Socket.IO)
│   ├── config/                # Конфигурационные файлы
│   │   ├── database.config.js # Настройки подключения к БД
│   │   └── salebot.config.js  # Настройки Salebot API
│   ├── controllers/           # Контроллеры (бизнес-логика)
│   │   ├── chat.controller.js     # Управление чатами
│   │   ├── payment.controller.js  # Управление платежами
│   │   └── referal.controller.js  # Управление рефералами
│   ├── middleware/            # Middleware
│   │   ├── api-auth.js        # Аутентификация API
│   │   ├── rate-limiter.js    # Ограничение запросов
│   │   └── request-monitor.js # Мониторинг запросов
│   ├── models/                # Модели данных (Mongoose схемы)
│   │   ├── chat.model.js      # Модель чата
│   │   ├── message.model.js   # Модель сообщения
│   │   ├── payment.model.js   # Модель платежа
│   │   └── referal.model.js   # Модель реферала
│   ├── routes/                # Маршруты (API endpoints)
│   │   ├── telegram.routes.js # Маршруты Telegram чата
│   │   ├── readonly.routes.js # Read-only маршруты
│   │   ├── payment.routes.js  # Маршруты платежей
│   │   └── referal.routes.js  # Маршруты рефералов
│   ├── services/              # Сервисы (бизнес-логика)
│   │   ├── telegram.service.js # Сервис Telegram бота
│   │   ├── socket.service.js   # Сервис Socket.IO
│   │   ├── payment.service.js  # Сервис платежей
│   │   ├── referal.service.js  # Сервис рефералов
│   │   └── salebot.service.js  # Сервис Salebot API
│   ├── utils/                 # Утилиты
│   │   └── error-handler.js   # Обработчик ошибок
│   └── views/                 # Шаблоны EJS
│       ├── layout.ejs         # Основной макет
│       ├── referral-network.ejs # Интерфейс реферальной сети
│       └── telegram-unified.ejs # Унифицированный интерфейс чата
├── .env                       # Переменные окружения (не в git)
├── .gitignore                # Игнорируемые файлы
├── docker-compose.yml        # Docker Compose конфигурация
├── Dockerfile                # Docker образ приложения
├── Makefile                  # Команды для Docker
├── nginx.conf                # Конфигурация Nginx
├── package.json              # Зависимости и скрипты
└── README.md                 # Документация
```

## 🗄️ Модели данных

### Referal (Реферал)

Основная модель для хранения информации о рефералах:

```javascript
{
  referal_id: String,           // Уникальный ID реферала (обязательное, индексированное)
  referer_id: String,           // ID реферера (родителя, индексированное)
  reg_date: Date,               // Дата регистрации (индексированное)
  referal_nickname: String,     // Никнейм реферала
  referer_nickname: String,     // Никнейм реферера
  referal_name: String,         // Имя реферала
  channel_activity: String,     // Активность в канале (по умолчанию 'Неактивен')
  referral_link_url: String,    // Реферальная ссылка
  personal_channel_link: String, // Ссылка на личный канал
  utm: String,                  // UTM метки
  createdAt: Date,              // Автоматически
  updatedAt: Date               // Автоматически
}
```

**Индексы для оптимизации:**
- Уникальный индекс: `{ referal_id: 1 }`
- Составной индекс: `{ referer_id: 1, reg_date: 1 }`
- Составной индекс: `{ referer_id: 1, referal_id: 1 }`
- Составной индекс: `{ reg_date: 1, referer_id: 1 }`

### Payment (Платеж)

Модель для хранения информации о платежах:

```javascript
{
  userId: String,               // ID пользователя (ссылка на referal_id, индексированное)
  paymentDate: Date,            // Дата платежа
  amount: Number,               // Сумма платежа
  currency: String,             // Валюта (по умолчанию USD)
  paymentMethod: String,        // Метод платежа
  status: String,               // Статус: pending/success/failed
  transactionId: String,        // ID транзакции (уникальный)
  subscriptionId: String,       // ID подписки
  createdAt: Date,              // Автоматически
  updatedAt: Date               // Автоматически
}
```

### Chat (Чат)

Модель для хранения информации о чатах Telegram:

```javascript
{
  chatId: Number,               // Уникальный ID чата (обязательное, индексированное)
  userId: Number,               // ID пользователя Telegram (индексированное)
  username: String,             // Username пользователя
  firstName: String,            // Имя пользователя
  lastName: String,             // Фамилия пользователя
  isActive: Boolean,            // Активность чата (по умолчанию true)
  lastMessageAt: Date,          // Время последнего сообщения (индексированное)
  unreadCount: Number,          // Количество непрочитанных сообщений
  isBlocked: Boolean,           // Заблокирован ли чат
  metadata: Mixed,              // Дополнительные данные
  createdAt: Date,              // Автоматически
  updatedAt: Date               // Автоматически
}
```

**Индексы для оптимизации:**
- Уникальный индекс: `{ chatId: 1 }`
- Индекс: `{ userId: 1 }`
- Составной индекс: `{ isActive: 1, lastMessageAt: -1 }`
- Индекс: `{ createdAt: -1 }`

### Message (Сообщение)

Модель для хранения сообщений в чатах:

```javascript
{
  messageId: Number,            // ID сообщения Telegram (обязательное)
  chatId: Number,               // ID чата (обязательное, индексированное)
  userId: Number,               // ID пользователя (обязательное, индексированное)
  text: String,                 // Текст сообщения (обязательное)
  messageType: String,          // Тип: text/photo/document/sticker/voice/video/location/contact
  isFromBot: Boolean,           // От бота или от пользователя
  isRead: Boolean,              // Прочитано ли сообщение
  replyToMessageId: Number,     // ID сообщения, на которое отвечают
  metadata: Mixed,              // Дополнительные данные
  createdAt: Date,              // Автоматически
  updatedAt: Date               // Автоматически
}
```

**Индексы для оптимизации:**
- Составной индекс: `{ chatId: 1, createdAt: -1 }`
- Составной индекс: `{ userId: 1, createdAt: -1 }`
- Индекс: `{ messageId: 1 }`
- Составной индекс: `{ isFromBot: 1, isRead: 1 }`

## 🔧 API Endpoints

### Основные маршруты

| Метод | Endpoint | Описание | Защита |
|-------|----------|----------|--------|
| GET | `/` | Главная страница (редирект на `/network`) | - |
| GET | `/network` | Веб-интерфейс реферальной сети | - |
| GET | `/network/:referalId` | Реферальная сеть конкретного пользователя | - |
| GET | `/health` | Health check сервера | - |
| GET | `/stats` | Статистика мониторинга запросов | - |

### API Рефералов (CRUD операции)

| Метод | Endpoint | Описание | Защита |
|-------|----------|----------|--------|
| POST | `/api/referals` | Создать нового реферала (строгая проверка дублирования) | API Key (Write) |
| POST | `/api/referals/upsert` | Создать или обновить реферала (безопасно) | API Key (Write) |
| GET | `/api/referals/:referalId` | Получить реферала по ID | API Key |
| **PUT** | **`/api/referals/:referalId`** | **Обновить данные реферала (включая referer_id, referer_nickname)** | **API Key (Write)** |
| DELETE | `/api/referals/:referalId` | Удалить реферала | API Key (Write) |
| GET | `/api/referrals/tree` | Получить дерево всех рефералов | API Key |
| GET | `/api/referrals/activity-stats` | Получить статистику активности | API Key |
| GET | `/api/referrals/:referalId/activity-stats` | Статистика активности пользователя | API Key |
| GET | `/api/referrals/:referalId/tree` | Дерево рефералов пользователя | API Key |

> 💡 **Подробнее об обновлении данных:** См. [API Update Guide](API_UPDATE_GUIDE.md)

### API Платежей

| Метод | Endpoint | Описание | Защита |
|-------|----------|----------|--------|
| POST | `/api/payments` | Создать новый платеж | API Key (Write) |
| GET | `/api/payments/user/:userId` | Получить платежи пользователя | API Key |

### API Telegram чата

| Метод | Endpoint | Описание | Защита |
|-------|----------|----------|--------|
| GET | `/telegram` | Веб-интерфейс унифицированного чата | Rate Limit |
| GET | `/telegram/:chatId` | Веб-интерфейс чата с выбранным чатом | Rate Limit |
| GET | `/api/chats` | Получить список чатов | API Key |
| GET | `/api/chats/stats` | Получить статистику чатов | API Key |
| GET | `/api/chats/:chatId` | Получить чат по ID | API Key |
| GET | `/api/chats/:chatId/messages` | Получить сообщения чата | API Key |
| POST | `/api/chats/:chatId/send` | Отправить сообщение в чат (API) | API Key |
| POST | `/telegram/chats/:chatId/send` | Отправить сообщение в чат (Web) | Rate Limit |
| PATCH | `/api/chats/:chatId/status` | Обновить статус чата | API Key |

### Read-only API endpoints

| Метод | Endpoint | Описание | Защита |
|-------|----------|----------|--------|
| GET | `/readonly` | Веб-интерфейс только для чтения | API Key + Rate Limit |
| GET | `/api/readonly/referrals/tree` | Получить дерево всех рефералов | API Key + Rate Limit |
| GET | `/api/readonly/referrals/activity-stats` | Получить статистику активности | API Key + Rate Limit |
| GET | `/api/readonly/referrals/:referalId/activity-stats` | Статистика активности пользователя | API Key + Rate Limit |
| GET | `/api/readonly/referrals/:referalId/tree` | Дерево рефералов пользователя | API Key + Rate Limit |

## 🎨 Frontend компоненты

### Веб-интерфейс
- **layout.ejs** - основной макет приложения
- **referral-network.ejs** - современный интерфейс реферальной сети
- **telegram-unified.ejs** - унифицированный интерфейс чата с Telegram
- **style.css** - стили для таблицы и интерактивных элементов
- **script.js** - JavaScript для управления деревом и поиском

### Функциональность
- **Современный дизайн** - обновленный интерфейс с улучшенной UX
- **Интерактивное дерево** - разворачивание/сворачивание веток
- **Статистика в реальном времени** - отображение количества приглашенных, активных, неактивных
- **Поиск и фильтрация** - быстрый поиск по рефералам
- **Визуальные линии** - отображение связей в дереве
- **Адаптивный дизайн** - поддержка мобильных устройств
- **Кнопки управления** - очистка, обновление, раскрытие всех веток
- **Чат интерфейс** - управление Telegram чатами в реальном времени
- **WebSocket** - мгновенная синхронизация сообщений

## ⚙️ Конфигурация

### Переменные окружения (.env)

```bash
# База данных
MONGODB_URI=mongodb://localhost:27017/royalq-salebot

# Salebot API
SALEBOT_API_BASE_URL=https://api.salebot.pro
SALEBOT_API_KEY=your_api_key_here

# Telegram Bot
TELEGRAM_BOT_TOKEN=your_telegram_bot_token

# Сервер
PORT=3000
NODE_ENV=production

# Безопасность API
API_SECRET_KEY=your_secret_key_for_write_access
API_READONLY_KEY=your_readonly_key_for_read_access
JWT_SECRET=your_jwt_secret_key
SESSION_SECRET=your_session_secret_key

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000                 # 1 минута
RATE_LIMIT_MAX_REQUESTS=10000               # Максимум запросов для веб-интерфейса
API_RATE_LIMIT_MAX_REQUESTS=10000           # Максимум запросов для API

# Docker MongoDB (только для Docker)
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=password123
MONGO_DATABASE=royalq-salebot
MONGO_PORT=27017
```

### Примеры конфигурационных файлов
- `env.production.example` - пример для продакшна
- `env.server.example` - пример для сервера
- `env.telegram.example` - пример для Telegram бота

## 🚀 Развертывание

### Локальная разработка

```bash
# Установка зависимостей
npm install

# Настройка переменных окружения
cp env.production.example .env
# Отредактируйте .env файл

# Инициализация базы данных с тестовыми данными
npm run init-db

# Запуск в режиме разработки
npm run dev
```

### Docker (Рекомендуется для продакшна)

#### Быстрый запуск

```bash
# Создайте .env файл
cp env.production.example .env
# Отредактируйте .env файл

# Запустите все сервисы (MongoDB + App + Nginx)
make up

# Инициализируйте тестовые данные (опционально)
make init-data

# Проверьте статус
make status

# Посмотрите логи
make logs
```

#### Полный список команд Makefile

```bash
make help              # Показать все доступные команды
make build             # Собрать Docker образы
make up                # Запустить все сервисы
make up-build          # Запустить с пересборкой
make down              # Остановить все сервисы
make restart           # Перезапустить все сервисы
make logs              # Показать логи всех сервисов
make logs-app          # Показать логи приложения
make logs-db           # Показать логи MongoDB
make clean             # Очистить все контейнеры и образы
make init-data         # Инициализировать тестовые данные
make shell             # Войти в контейнер приложения
make db-shell          # Войти в MongoDB shell
make production        # Запустить в продакшн режиме
make deploy            # Полный деплой на сервер
make backup            # Создать бэкап базы данных
make restore           # Восстановить базу данных
make check-duplicates  # Проверить дубликаты в базе данных
make clean-duplicates  # Очистить дубликаты в базе данных
make check-indexes     # Проверить уникальные индексы
make test-duplicates   # Протестировать защиту от дублирования
```

### Традиционное развертывание (без Docker)

```bash
# Установка зависимостей
npm install --production

# Настройка переменных окружения
cp env.production.example .env
# Отредактируйте .env файл

# Запуск с PM2
pm2 start src/server.js --name "royalq-salebot"
pm2 save
pm2 startup
```

### GitHub Actions

Автоматический деплой настроен через GitHub Actions:
- Триггер: push в ветку `main`
- Платформа: Ubuntu Latest
- Node.js: версия 20
- Деплой: SSH на сервер с PM2 или Docker

## 🔐 Безопасность

### Система аутентификации API

Приложение использует двухуровневую систему API ключей:

1. **API_SECRET_KEY** - полный доступ (чтение и запись)
2. **API_READONLY_KEY** - только чтение данных

**Использование:**

```bash
# В заголовках
curl -H "x-api-key: your_api_key" http://localhost:3000/api/referals

# Или в query параметрах
curl http://localhost:3000/api/referals?api_key=your_api_key
```

### Rate Limiting

Защита от DDoS атак и злоупотреблений:
- **Веб-интерфейс**: 10000 запросов в минуту (настраивается)
- **API**: 10000 запросов в минуту (настраивается)
- Автоматическая блокировка при превышении лимита
- Информация о лимитах в заголовках ответа

### Request Monitoring

Система мониторинга запросов:
- Отслеживание количества запросов
- Анализ времени отклика
- Статистика по endpoints и IP адресам
- Предсказание нагрузки
- Уведомления о подозрительной активности

### Текущие меры безопасности
- ✅ Двухуровневая API аутентификация
- ✅ Rate limiting (защита от DDoS)
- ✅ Request monitoring (анализ нагрузки)
- ✅ Валидация входных данных
- ✅ Обработка ошибок без утечки информации
- ✅ Использование переменных окружения для секретов
- ✅ IP whitelisting (опционально)
- ✅ HTTPS через Nginx (в Docker)

### Планируемые улучшения
- [ ] JWT токены для пользователей
- [ ] OAuth2 интеграция
- [ ] CORS настройки
- [ ] Более строгая валидация схем данных
- [ ] Логирование всех API запросов

## 🧪 Тестирование

### Система тестирования

Приложение включает полноценную систему тестирования:

#### Полное тестирование (`npm run test-backend`)
- ✅ **Подключение к базе данных** - проверка MongoDB
- ✅ **API эндпоинты** - все маршруты и endpoints
- ✅ **Реферальная система** - создание, получение, дерево рефералов
- ✅ **Платежная система** - создание и получение платежей
- ✅ **Производительность** - параллельные запросы и время отклика
- ✅ **Автоматическая очистка** - удаление тестовых данных

#### Тестирование безопасности API (`npm run test-api-security`)
- ✅ Проверка защиты endpoints
- ✅ Тестирование API ключей
- ✅ Проверка rate limiting
- ✅ Тестирование read-only ключей

#### Тестирование Telegram бота (`npm run test-telegram-bot`)
- ✅ Проверка подключения к Telegram API
- ✅ Тестирование команд бота
- ✅ Проверка сохранения сообщений

#### Мониторинг в реальном времени (`npm run monitor-backend`)
- 🔍 Проверка состояния сервера каждые 30 секунд
- 📊 Статистика успешности запросов
- ⏱️ Мониторинг времени отклика
- 🚨 Уведомления о проблемах

#### Быстрая проверка (`npm run quick-test`)
- ⚡ Проверка основных функций за 2-3 секунды
- 🏥 Health check сервера
- 🌐 Доступность веб-интерфейса
- 🔗 Работоспособность API

### Управление базой данных

```bash
npm run check-db           # Проверка подключения к MongoDB
npm run init-db            # Инициализация с тестовыми данными
npm run clear-db           # Очистка базы данных
npm run backup-db          # Создание резервной копии
npm run backup-secure      # Безопасная резервная копия
npm run backup-list        # Список резервных копий
```

### Тестирование и анализ

```bash
npm run test-backend       # Полное тестирование бэкэнда
npm run test-api-security  # Тестирование безопасности API
npm run test-telegram-bot  # Тестирование Telegram бота
npm run test-telegram-webapp # Тестирование веб-приложения Telegram
npm run test-readonly      # Тестирование read-only endpoints
npm run monitor-backend    # Мониторинг в реальном времени
npm run monitor-realtime   # Мониторинг реального времени
npm run quick-test         # Быстрая проверка
npm run analyze-load       # Анализ нагрузки
```

## 📊 Мониторинг и логирование

### Логирование
- **Morgan** - HTTP запросы
- **Console** - ошибки и отладочная информация
- **PM2** - логи процессов (при использовании PM2)
- **Docker logs** - логи контейнеров (при использовании Docker)

### Мониторинг
- ✅ **Статус сервера** через PM2 или Docker
- ✅ **Проверка подключения** к БД
- ✅ **API health checks** - `/health` endpoint
- ✅ **Статистика запросов** - `/stats` endpoint
- ✅ **Мониторинг в реальном времени** - автоматические проверки
- ✅ **Логирование производительности** - время отклика и статистика
- ✅ **Request monitoring** - анализ нагрузки и предсказание
- ✅ **WebSocket мониторинг** - отслеживание подключений Socket.IO

### Endpoints мониторинга

```bash
# Health check
curl http://localhost:3000/health

# Статистика запросов
curl http://localhost:3000/stats
```

## 🔄 Бизнес-логика

### Реферальная система
1. **Создание реферала** - регистрация нового участника с защитой от дубликатов
2. **Построение дерева** - рекурсивное построение до 4 уровней
3. **Подсчет рефералов** - автоматический расчет общего количества
4. **Связи с платежами** - привязка платежей к рефералам
5. **Статистика активности** - подсчет активных/неактивных рефералов

### Telegram Bot система
1. **Прием сообщений** - автоматическое сохранение всех сообщений
2. **Отправка сообщений** - через API или веб-интерфейс
3. **Управление чатами** - создание, обновление, блокировка чатов
4. **Уведомления в реальном времени** - через Socket.IO
5. **Статистика чатов** - непрочитанные сообщения, активность

### Socket.IO (реальное время)
1. **Подключение к чату** - `join_chat` event
2. **Отправка сообщений** - `send_message` event
3. **Получение истории** - `get_message_history` event
4. **Уведомления** - `new_message` event
5. **Статус чата** - `chat_status_changed` event

### Обработка ошибок
- Централизованный обработчик ошибок
- Логирование всех операций
- Валидация данных на уровне моделей
- Graceful degradation для API

## 📈 Производительность

### Оптимизации
- **Mongoose .lean()** - оптимизация запросов к БД
- **Индексы** - на часто используемые поля
- **Составные индексы** - для сложных запросов
- **Статические файлы** - кэширование через Express/Nginx
- **Рекурсивные запросы** - ограничение глубины дерева
- **WebSocket** - мгновенная синхронизация без polling
- **Docker** - изоляция и оптимизация ресурсов

### Мониторинг производительности
- Время ответа API
- Использование памяти
- Количество подключений к БД
- Количество активных WebSocket соединений
- Анализ нагрузки и предсказание

## 🔮 Планы развития

### Краткосрочные (1-2 месяца)
- [x] ✅ Улучшить UI/UX - современный интерфейс реализован
- [x] ✅ Добавить систему тестирования - полноценное тестирование готово
- [x] ✅ Реализовать мониторинг - мониторинг в реальном времени работает
- [x] ✅ Telegram Bot интеграция - полностью реализовано
- [x] ✅ Socket.IO для реального времени - работает
- [x] ✅ Docker контейнеризация - готово
- [x] ✅ API безопасность - двухуровневая система ключей
- [ ] Добавить экспорт данных (CSV, Excel)
- [ ] Реализовать уведомления по email
- [ ] Улучшить аналитику рефералов

### Среднесрочные (3-6 месяцев)
- [ ] Мобильное приложение (React Native)
- [ ] Расширенная аналитика и отчеты
- [ ] Интеграция с внешними платежными системами
- [ ] API для мобильных приложений
- [ ] Telegram Mini App интеграция
- [ ] Система уведомлений через Telegram

### Долгосрочные (6+ месяцев)
- [ ] Микросервисная архитектура
- [ ] Машинное обучение для аналитики
- [ ] Масштабирование на несколько серверов
- [ ] Интеграция с CRM системами
- [ ] Система геймификации для рефералов

## 👥 Команда и контакты

### Разработка
- **Backend**: Node.js, Express.js, MongoDB, Socket.IO, Telegram Bot API
- **Frontend**: EJS, CSS3, JavaScript, Socket.IO Client
- **DevOps**: Docker, Docker Compose, Nginx, GitHub Actions, PM2

### Технологии и инструменты
- **Контейнеризация**: Docker + Docker Compose
- **Reverse Proxy**: Nginx
- **База данных**: MongoDB 7.0
- **Реальное время**: Socket.IO
- **Telegram**: node-telegram-bot-api
- **Безопасность**: API Keys, Rate Limiting, Request Monitoring

## 🎯 Быстрый старт

### Для разработчиков (локально)

```bash
# Клонирование репозитория
git clone <repository-url>
cd royalq-salebot

# Установка зависимостей
npm install

# Настройка окружения
cp env.production.example .env
# Отредактируйте .env файл

# Инициализация базы данных
npm run init-db

# Запуск в режиме разработки
npm run dev
```

### Для разработчиков (Docker)

```bash
# Клонирование репозитория
git clone <repository-url>
cd royalq-salebot

# Настройка окружения
cp env.production.example .env
# Отредактируйте .env файл

# Запуск всех сервисов
make up

# Инициализация данных
make init-data

# Просмотр логов
make logs
```

### Для тестирования

```bash
# Быстрая проверка
npm run quick-test

# Полное тестирование
npm run test-backend

# Тестирование безопасности
npm run test-api-security

# Мониторинг
npm run monitor-backend
```

### Для продакшна

```bash
# Docker (рекомендуется)
make production

# Или традиционный способ
npm install --production
npm start
```

## 📞 Поддержка

### Полезные команды

**Локальная разработка:**
```bash
npm start                  # Запуск приложения
npm run dev                # Запуск в режиме разработки
npm run test-backend       # Полное тестирование
npm run monitor-backend    # Мониторинг в реальном времени
npm run quick-test         # Быстрая проверка
npm run check-db           # Проверка базы данных
npm run backup-db          # Резервное копирование
```

**Docker:**
```bash
make help                  # Список всех команд
make up                    # Запустить все сервисы
make down                  # Остановить все сервисы
make logs                  # Просмотр логов
make backup                # Создать бэкап
make production            # Запустить в продакшн режиме
```

### Контакты
- **Документация**: README.md, API_SECURITY.md
- **API**: `/health` для проверки состояния
- **Статистика**: `/stats` для мониторинга
- **Веб-интерфейс**: `/network` для просмотра реферальной сети
- **Telegram чат**: `/telegram` для управления чатами

---

**Документация обновлена**: 19 ноября 2025  
**Версия приложения**: 2.0.0  
**Статус**: 100% работоспособность ✅

## 📚 Дополнительная документация

- [API Security](API_SECURITY.md) - подробная документация по безопасности API
- [API Update Guide](API_UPDATE_GUIDE.md) - руководство по обновлению данных через API
- [Examples](examples/) - примеры использования API
