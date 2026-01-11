# RoyalQ Salebot - Multi-Project Bot Management System

## Быстрый старт

### 1. Авторизация

1. Откройте http://localhost:3000/login
2. Скопируйте 6-символьный код (например: `5ANH3I`)
3. Откройте вашего бота в Telegram
4. Отправьте: `/login 5ANH3I`
5. Вы автоматически войдете в систему

**Первый пользователь автоматически получает роль `admin`**

---

## Управление проектами

### Создание проекта

1. Перейдите в http://localhost:3000/dashboard/projects
2. Нажмите "Создать проект"
3. Введите название и описание
4. Готово! Проект создан

### Удаление проекта

1. Нажмите на меню проекта (⋮)
2. Выберите "Удалить"
3. Подтвердите действие

⚠️ **Внимание:** Все боты проекта будут деактивированы

---

## Управление ботами

### Добавление бота

1. Откройте проект → "Боты проекта"
2. Нажмите "Добавить бота"
3. Получите токен от @BotFather:
   - Отправьте `/newbot`
   - Следуйте инструкциям
   - Скопируйте токен (формат: `123456789:ABCdef...`)
4. Вставьте токен и нажмите "Добавить"

Бот автоматически запустится и начнет принимать сообщения!

### Управление ботом

**Перезапуск:**

- Нажмите кнопку 🔄 рядом с ботом

**Удаление:**

- Нажмите кнопку 🗑️
- Подтвердите удаление

**Статусы:**

- 🟢 **Подключен** - бот работает
- 🔴 **Ошибка** - проблема с токеном или API
- ⚫ **Отключен** - бот остановлен

---

## Автоматизация

### Создание правила через API

```bash
curl -X POST http://localhost:3000/api/projects/PROJECT_ID/automations \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Приветствие новых пользователей",
    "trigger": {
      "type": "command",
      "value": "/start"
    },
    "actions": [
      {
        "order": 0,
        "type": "send_message",
        "config": {
          "text": "👋 Добро пожаловать! Я бот для управления вашими задачами."
        }
      },
      {
        "order": 1,
        "type": "add_tag",
        "config": {
          "tag": "new_user"
        }
      }
    ]
  }'
```

### Типы триггеров

| Тип        | Описание           | Пример значения    |
| ---------- | ------------------ | ------------------ |
| `command`  | Команда бота       | `/start`, `/help`  |
| `keyword`  | Ключевое слово     | `привет`, `помощь` |
| `new_user` | Новый пользователь | -                  |

### Типы действий

| Тип             | Описание             | Конфигурация                                |
| --------------- | -------------------- | ------------------------------------------- |
| `send_message`  | Отправить сообщение  | `{ "text": "Текст" }`                       |
| `send_keyboard` | Сообщение с кнопками | `{ "text": "Выберите:", "buttons": [...] }` |
| `add_tag`       | Добавить тег         | `{ "tag": "vip" }`                          |
| `remove_tag`    | Удалить тег          | `{ "tag": "new" }`                          |
| `delay`         | Задержка             | `{ "duration": 2000 }`                      |

### Управление правилами

**Получить список:**

```bash
GET /api/projects/:projectId/automations
```

**Включить/выключить:**

```bash
POST /api/automations/:ruleId/toggle
```

**Статистика:**

```bash
GET /api/automations/:ruleId/stats
```

Ответ:

```json
{
  "triggerCount": 150,
  "successCount": 148,
  "errorCount": 2,
  "lastTriggered": "2026-01-11T14:20:00Z"
}
```

---

## Работа с чатами

### Просмотр чатов

Существующая страница чатов: http://localhost:3000/telegram

**Фильтрация по боту:**

- Все чаты автоматически привязаны к `botId`
- Можно добавить фильтр в UI (будет в следующей версии)

### Отправка сообщений

Используйте существующий интерфейс чатов или API:

```javascript
// Через BotManager
const botManager = require("./services/bot-manager.service.js").default;
const bot = botManager.getBotInstance("bot_xxxxx");
bot.sendMessage(chatId, "Привет!");
```

---

## API Reference

### Projects

| Method | Endpoint            | Описание             |
| ------ | ------------------- | -------------------- |
| GET    | `/api/projects`     | Список проектов      |
| POST   | `/api/projects`     | Создать проект       |
| GET    | `/api/projects/:id` | Информация о проекте |
| PUT    | `/api/projects/:id` | Обновить проект      |
| DELETE | `/api/projects/:id` | Удалить проект       |

### Bots

| Method | Endpoint                 | Описание          |
| ------ | ------------------------ | ----------------- |
| GET    | `/api/projects/:id/bots` | Список ботов      |
| POST   | `/api/projects/:id/bots` | Добавить бота     |
| GET    | `/api/bots/:id`          | Информация о боте |
| PUT    | `/api/bots/:id`          | Обновить бота     |
| DELETE | `/api/bots/:id`          | Удалить бота      |
| POST   | `/api/bots/:id/restart`  | Перезапустить     |
| GET    | `/api/bots/:id/status`   | Статус бота       |

### Automation

| Method | Endpoint                        | Описание             |
| ------ | ------------------------------- | -------------------- |
| GET    | `/api/projects/:id/automations` | Список правил        |
| POST   | `/api/projects/:id/automations` | Создать правило      |
| GET    | `/api/automations/:id`          | Информация о правиле |
| PUT    | `/api/automations/:id`          | Обновить правило     |
| DELETE | `/api/automations/:id`          | Удалить правило      |
| POST   | `/api/automations/:id/toggle`   | Вкл/Выкл             |
| GET    | `/api/automations/:id/stats`    | Статистика           |

---

## Примеры использования

### Пример 1: Автоответчик

```json
{
  "name": "Автоответ на 'привет'",
  "trigger": {
    "type": "keyword",
    "value": "привет"
  },
  "actions": [
    {
      "order": 0,
      "type": "send_message",
      "config": {
        "text": "Привет! Чем могу помочь?"
      }
    }
  ]
}
```

### Пример 2: Приветствие + Меню

```json
{
  "name": "Приветствие с меню",
  "trigger": {
    "type": "command",
    "value": "/start"
  },
  "actions": [
    {
      "order": 0,
      "type": "send_keyboard",
      "config": {
        "text": "Выберите раздел:",
        "buttons": [
          { "text": "📦 Каталог", "callback_data": "catalog" },
          { "text": "💰 Оплата", "callback_data": "payment" },
          { "text": "ℹ️ Помощь", "callback_data": "help" },
          { "text": "📞 Контакты", "callback_data": "contacts" }
        ]
      }
    },
    {
      "order": 1,
      "type": "add_tag",
      "config": {
        "tag": "new_user"
      }
    }
  ]
}
```

---

## Troubleshooting

### Бот не подключается

**Возможные причины:**

1. Неверный API токен
2. Токен уже используется в другом месте
3. Проблемы с сетью

**Решение:**

1. Проверьте токен в @BotFather
2. Убедитесь, что токен не используется в других приложениях
3. Перезапустите бота через кнопку 🔄

### Автоматизация не срабатывает

**Проверьте:**

1. Правило включено (`isActive: true`)
2. Триггер корректно настроен
3. Бот запущен и статус "Подключен"

**Отладка:**

```bash
# Проверить статистику правила
GET /api/automations/:ruleId/stats

# Посмотреть логи сервера
npm run dev
```

### Проблемы с авторизацией

**Если код не работает:**

1. Код действителен только 10 минут
2. Обновите страницу и получите новый код
3. Убедитесь, что используете правильного бота

---

## Архитектура

```
royalq-salebot/
├── src/
│   ├── models/           # Mongoose модели
│   │   ├── project.model.js
│   │   ├── bot.model.js
│   │   ├── automation-rule.model.js
│   │   ├── user.model.js
│   │   ├── auth-token.model.js
│   │   ├── chat.model.js
│   │   └── message.model.js
│   │
│   ├── services/         # Бизнес-логика
│   │   ├── bot-manager.service.js      # Управление ботами
│   │   ├── automation-executor.service.js  # Выполнение правил
│   │   └── socket.service.js
│   │
│   ├── routes/           # API маршруты
│   │   ├── auth.routes.js
│   │   ├── project.routes.js
│   │   ├── bot.routes.js
│   │   └── automation.routes.js
│   │
│   ├── views/            # EJS шаблоны
│   │   ├── login-bot.ejs
│   │   ├── projects-list.ejs
│   │   └── bots-list.ejs
│   │
│   └── middleware/       # Промежуточное ПО
│       └── auth.middleware.js
│
└── scripts/
    └── migrate-to-multiproject.js  # Миграция данных
```

---

## Что дальше?

### Готово ✅

- Авторизация через Telegram
- Управление проектами
- Управление ботами
- Базовая автоматизация (API)
- Миграция существующих данных

### В разработке 🚧

- UI конструктор автоматизации
- Расширенные триггеры (расписание, условия)
- Webhook действия
- Аналитика и отчеты

### Планируется 📋

- Экспорт/импорт правил
- Шаблоны автоматизации
- A/B тестирование сообщений
- Интеграции с внешними сервисами

---

## Техподдержка

**Логи сервера:**

```bash
npm run dev
```

**Перезапуск всех ботов:**

```bash
# Перезапустить сервер
Ctrl+C
npm run dev
```

**Резервное копирование БД:**

```bash
npm run backup-db
```

---

## Лицензия

Проект создан для клуба RoyalQ.

© 2026 RoyalQ Salebot
