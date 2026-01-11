# Инструкция по настройке Telegram Login

## Шаг 1: Получить username бота

1. Откройте [@BotFather](https://t.me/BotFather) в Telegram
2. Отправьте команду `/mybots`
3. Выберите вашего бота
4. Запомните username бота (например: `royalq_bot`)

## Шаг 2: Настроить domain

1. Откройте [@BotFather](https://t.me/BotFather)
2. Отправьте команду `/setdomain`
3. Выберите вашего бота
4. Введите домен:
   - **Для локальной разработки**: `localhost` (НЕ `localhost:3000`)
   - **Для продакшена**: `yourdomain.com` (без http/https)

## Шаг 3: Обновить .env файл

Добавьте или обновите следующие переменные в вашем `.env`:

```bash
# Telegram Bot Username (без @)
TELEGRAM_BOT_USERNAME=royalq_bot

# App URL
APP_URL=http://localhost:3000

# Session Secret (сгенерируйте новый)
SESSION_SECRET=your-random-secret-here
```

Для генерации SESSION_SECRET:

```bash
openssl rand -base64 32
```

## Шаг 4: Перезапустить приложение

```bash
# Остановите текущий процесс (Ctrl+C)
# Затем запустите снова:
npm run dev
```

## Шаг 5: Протестировать

1. Откройте в браузере: http://localhost:3000/login
2. Нажмите кнопку "Login with Telegram"
3. Подтвердите авторизацию в Telegram
4. Вы будете перенаправлены в dashboard

## Troubleshooting

### Ошибка "invalid_signature"

- Убедитесь, что `TELEGRAM_BOT_TOKEN` в `.env` корректный
- Проверьте, что не скопировали лишние пробелы

### Кнопка Telegram не появляется

- Проверьте `TELEGRAM_BOT_USERNAME` в `.env`
- Убедитесь, что вы настроили domain в BotFather
- Откройте консоль браузера (F12) и проверьте ошибки

### "session_expired"

- Попробуйте обновить страницу и войти заново
- Проверьте системное время на вашем компьютере

### Первый пользователь

- Первый пользователь автоматически получает роль `admin`
- Все последующие - роль `viewer` (только просмотр)
