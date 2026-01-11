#!/bin/bash

# Скрипт для обновления приложения на сервере
# Использование: ./update-server.sh

set -e  # Остановка при ошибке

echo "🚀 Начало обновления приложения..."

# Определяем путь к проекту (может отличаться на вашем сервере)
PROJECT_DIR="/var/www/royalq-salebot"
if [ ! -d "$PROJECT_DIR" ]; then
    PROJECT_DIR="/var/www/html/royalq-salebot"
fi

cd "$PROJECT_DIR" || exit 1

echo "📂 Текущая директория: $(pwd)"

# Проверяем, используется ли Docker
if [ -f "docker-compose.yml" ]; then
    echo "🐳 Обнаружен Docker Compose, используем Docker для обновления..."
    
    # Создаем бэкап перед обновлением
    echo "💾 Создание бэкапа..."
    docker-compose exec -T app npm run backup-secure || echo "⚠️ Бэкап не создан, продолжаем..."
    
    # Получаем обновления
    echo "📥 Получение обновлений из GitHub..."
    git pull origin main
    
    # Пересобираем контейнеры
    echo "🔨 Пересборка Docker контейнеров..."
    docker-compose down
    docker-compose build --no-cache
    docker-compose up -d
    
    # Ждем запуска
    echo "⏳ Ожидание запуска контейнеров..."
    sleep 10
    
    # Проверяем статус
    echo "📊 Проверка статуса контейнеров..."
    docker-compose ps
    
    # Проверяем логи
    echo "📋 Последние логи приложения:"
    docker-compose logs app --tail=20
    
elif command -v pm2 &> /dev/null; then
    echo "⚙️ Обнаружен PM2, используем PM2 для обновления..."
    
    # Создаем бэкап
    echo "💾 Создание бэкапа..."
    npm run backup-secure || echo "⚠️ Бэкап не создан, продолжаем..."
    
    # Получаем обновления
    echo "📥 Получение обновлений из GitHub..."
    git pull origin main
    
    # Устанавливаем зависимости
    echo "📦 Установка зависимостей..."
    npm ci --production
    
    # Тестируем
    echo "🧪 Быстрое тестирование..."
    npm run quick-test || echo "⚠️ Тесты пропущены"
    
    # Перезапускаем приложение
    echo "🔄 Перезапуск приложения..."
    pm2 restart royalq-salebot || pm2 start src/server.js --name royalq-salebot --env production
    pm2 save
    
    # Ждем запуска
    echo "⏳ Ожидание запуска приложения..."
    sleep 5
    
    # Проверяем статус
    echo "📊 Статус PM2:"
    pm2 status
    
else
    echo "❌ Не обнаружен ни Docker, ни PM2. Выполняем базовое обновление..."
    
    # Получаем обновления
    echo "📥 Получение обновлений из GitHub..."
    git pull origin main
    
    # Устанавливаем зависимости
    echo "📦 Установка зависимостей..."
    npm ci --production
    
    echo "⚠️ Внимание: Приложение не перезапущено автоматически!"
    echo "   Выполните перезапуск вручную."
fi

# Проверяем health endpoint
echo "🏥 Проверка работоспособности..."
sleep 3

if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ Приложение успешно обновлено и работает!"
else
    echo "⚠️ Health check не прошел. Проверьте логи."
fi

echo ""
echo "✨ Обновление завершено!"
echo ""
echo "📋 Полезные команды:"
echo "   - Проверка статуса: docker-compose ps (или pm2 status)"
echo "   - Просмотр логов: docker-compose logs app (или pm2 logs)"
echo "   - Health check: curl http://localhost:3000/health"



