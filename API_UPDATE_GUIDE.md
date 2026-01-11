# Руководство по обновлению данных через API

## 📋 Описание

API приложения позволяет обновлять данные рефералов через HTTP запросы. Все операции обновления защищены API ключом с правами записи (`API_SECRET_KEY`).

## 🔐 Аутентификация

Для обновления данных требуется **API_SECRET_KEY** (полный доступ на чтение и запись).

### Способы передачи API ключа:

1. **В заголовках (рекомендуется):**
```bash
x-api-key: your_api_secret_key
```

2. **В query параметрах:**
```bash
?api_key=your_api_secret_key
```

## 🔄 Методы обновления

### 1. PUT /api/referals/:referalId - Обновление конкретного реферала

Обновляет указанные поля реферала по его `referal_id`.

**URL:** `PUT /api/referals/:referalId`

**Защита:** API_SECRET_KEY (только запись)

**Параметры URL:**
- `referalId` - ID реферала для обновления

**Body (JSON):**
```json
{
  "referer_id": "новый_id_реферера",
  "referer_nickname": "новый_nickname",
  "referal_name": "Новое имя",
  "channel_activity": "Активен",
  "referral_link_url": "https://new-link.com",
  "personal_channel_link": "https://t.me/newchannel",
  "utm": "utm_source=new"
}
```

**Примечание:** Можно обновлять одно или несколько полей одновременно.

**Ответ (успех):**
```json
{
  "message": "Referal updated successfully",
  "data": {
    "referal_id": "user123",
    "referer_id": "новый_id_реферера",
    "referer_nickname": "новый_nickname",
    "referal_name": "Новое имя",
    "channel_activity": "Активен",
    "reg_date": "2024-11-19T12:00:00.000Z",
    "createdAt": "2024-11-19T12:00:00.000Z",
    "updatedAt": "2024-11-19T13:30:00.000Z"
  }
}
```

**Ответ (не найден):**
```json
{
  "message": "Referal not found"
}
```

### 2. POST /api/referals/upsert - Создание или обновление

Создает нового реферала, если не существует, или обновляет существующего.

**URL:** `POST /api/referals/upsert`

**Защита:** API_SECRET_KEY (только запись)

**Body (JSON):**
```json
{
  "referal_id": "user123",
  "referer_id": "parent456",
  "referer_nickname": "parent_nick",
  "referal_nickname": "user_nick",
  "referal_name": "User Name",
  "channel_activity": "Активен"
}
```

**Ответ:**
```json
{
  "message": "Referal created or updated successfully",
  "data": {
    "referal_id": "user123",
    "referer_id": "parent456",
    ...
  }
}
```

## 📝 Примеры использования

### Пример 1: Обновление referer_id

**cURL:**
```bash
curl -X PUT http://localhost:3000/api/referals/user123 \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_secret_key" \
  -d '{"referer_id": "new_parent_id"}'
```

**JavaScript (axios):**
```javascript
import axios from 'axios';

const response = await axios.put(
  'http://localhost:3000/api/referals/user123',
  {
    referer_id: 'new_parent_id'
  },
  {
    headers: {
      'x-api-key': 'your_secret_key',
      'Content-Type': 'application/json'
    }
  }
);

console.log(response.data);
```

**Python (requests):**
```python
import requests

url = 'http://localhost:3000/api/referals/user123'
headers = {
    'x-api-key': 'your_secret_key',
    'Content-Type': 'application/json'
}
data = {
    'referer_id': 'new_parent_id'
}

response = requests.put(url, json=data, headers=headers)
print(response.json())
```

### Пример 2: Обновление referer_nickname

**cURL:**
```bash
curl -X PUT http://localhost:3000/api/referals/user123 \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_secret_key" \
  -d '{"referer_nickname": "new_nickname"}'
```

**JavaScript (axios):**
```javascript
await axios.put(
  'http://localhost:3000/api/referals/user123',
  { referer_nickname: 'new_nickname' },
  {
    headers: {
      'x-api-key': 'your_secret_key',
      'Content-Type': 'application/json'
    }
  }
);
```

### Пример 3: Обновление нескольких полей одновременно

**cURL:**
```bash
curl -X PUT http://localhost:3000/api/referals/user123 \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_secret_key" \
  -d '{
    "referer_id": "new_parent_id",
    "referer_nickname": "new_nickname",
    "referal_name": "New User Name",
    "channel_activity": "Активен"
  }'
```

**JavaScript (axios):**
```javascript
await axios.put(
  'http://localhost:3000/api/referals/user123',
  {
    referer_id: 'new_parent_id',
    referer_nickname: 'new_nickname',
    referal_name: 'New User Name',
    channel_activity: 'Активен'
  },
  {
    headers: {
      'x-api-key': 'your_secret_key',
      'Content-Type': 'application/json'
    }
  }
);
```

### Пример 4: Использование upsert для массового обновления

**JavaScript (axios):**
```javascript
// Обновление или создание нескольких рефералов
const referrals = [
  {
    referal_id: 'user1',
    referer_id: 'parent1',
    referer_nickname: 'parent_nick1',
    referal_nickname: 'user_nick1'
  },
  {
    referal_id: 'user2',
    referer_id: 'parent2',
    referer_nickname: 'parent_nick2',
    referal_nickname: 'user_nick2'
  }
];

for (const referal of referrals) {
  await axios.post(
    'http://localhost:3000/api/referals/upsert',
    referal,
    {
      headers: {
        'x-api-key': 'your_secret_key',
        'Content-Type': 'application/json'
      }
    }
  );
}
```

## 🛡️ Безопасность

### API ключи

- **API_SECRET_KEY** - полный доступ (чтение + запись)
- **API_READONLY_KEY** - только чтение (для GET запросов)

### Rate Limiting

- Веб-интерфейс: 10000 запросов в минуту
- API: 10000 запросов в минуту

### Обработка ошибок

| Код | Описание | Решение |
|-----|----------|---------|
| 400 | Неверные данные | Проверьте формат данных в body |
| 401 | Неавторизован | Проверьте API ключ |
| 404 | Реферал не найден | Проверьте referal_id |
| 409 | Конфликт (дубликат) | Используйте /upsert или другой ID |
| 429 | Превышен лимит запросов | Подождите и повторите |
| 500 | Ошибка сервера | Проверьте логи сервера |

## 📊 Доступные поля для обновления

### Referal модель

| Поле | Тип | Описание |
|------|-----|----------|
| `referal_id` | String | ID реферала (не изменяется) |
| `referer_id` | String | ID реферера (родителя) |
| `referer_nickname` | String | Никнейм реферера |
| `referal_nickname` | String | Никнейм реферала |
| `referal_name` | String | Имя реферала |
| `channel_activity` | String | Активность в канале |
| `referral_link_url` | String | Реферальная ссылка |
| `personal_channel_link` | String | Ссылка на личный канал |
| `utm` | String | UTM метки |
| `reg_date` | Date | Дата регистрации |

## 🧪 Тестирование

### Запуск тестового скрипта

```bash
# Настройте .env файл с API_SECRET_KEY
npm run test-update-referal
```

### Ручное тестирование

1. **Создайте тестового реферала:**
```bash
curl -X POST http://localhost:3000/api/referals/upsert \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_secret_key" \
  -d '{
    "referal_id": "test_user_123",
    "referer_id": "test_parent",
    "referer_nickname": "test_parent_nick",
    "referal_nickname": "test_nick",
    "referal_name": "Test User"
  }'
```

2. **Обновите данные:**
```bash
curl -X PUT http://localhost:3000/api/referals/test_user_123 \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_secret_key" \
  -d '{
    "referer_id": "updated_parent",
    "referer_nickname": "updated_parent_nick"
  }'
```

3. **Проверьте обновление:**
```bash
curl -X GET http://localhost:3000/api/referals/test_user_123 \
  -H "x-api-key: your_secret_key"
```

4. **Удалите тестового реферала:**
```bash
curl -X DELETE http://localhost:3000/api/referals/test_user_123 \
  -H "x-api-key: your_secret_key"
```

## 💡 Советы и рекомендации

### 1. Используйте upsert для безопасности
Если не уверены, существует ли реферал, используйте `/api/referals/upsert` вместо PUT.

### 2. Обновляйте только нужные поля
Не обязательно передавать все поля - обновляйте только те, которые нужно изменить.

### 3. Проверяйте ответы
Всегда проверяйте статус код и содержимое ответа для обработки ошибок.

### 4. Используйте заголовки для API ключа
Для безопасности предпочтительнее передавать API ключ в заголовках, а не в URL.

### 5. Батчинг обновлений
Для массовых обновлений используйте пакетную обработку с задержками между запросами.

```javascript
// Плохо - слишком быстро
for (const item of items) {
  await updateReferal(item);
}

// Хорошо - с задержкой
for (const item of items) {
  await updateReferal(item);
  await sleep(100); // 100ms задержка
}
```

## 📖 Дополнительные ресурсы

- [README.md](README.md) - Основная документация проекта
- [API_SECURITY.md](API_SECURITY.md) - Документация по безопасности API
- [package.json](package.json) - Доступные команды npm

## 🆘 Поддержка

При возникновении проблем:

1. Проверьте логи сервера: `make logs-app` (Docker) или `pm2 logs` (PM2)
2. Проверьте подключение к API: `curl http://localhost:3000/health`
3. Убедитесь, что API ключ настроен правильно в `.env`
4. Проверьте, что сервер запущен и доступен

---

**Последнее обновление:** 19 ноября 2025  
**Версия API:** 2.0.0

