#!/bin/bash

echo "🛑 Остановка всех сервисов..."
echo ""

# Остановка бэкенда
echo "Остановка бэкенда..."
pkill -f "node.*server/index.js" 2>/dev/null
echo "✅ Бэкенд остановлен"

# Остановка PostgreSQL
echo "Остановка PostgreSQL..."
docker-compose down
echo "✅ PostgreSQL остановлен"

echo ""
echo "🎉 Все сервисы остановлены"
