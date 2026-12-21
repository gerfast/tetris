#!/bin/bash

echo "🎮 Запуск Тетрис с PostgreSQL..."
echo ""

# Проверка Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker не установлен. Установите Docker Desktop: https://www.docker.com/products/docker-desktop"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose не установлен."
    exit 1
fi

# Запуск PostgreSQL
echo "🐳 Запуск PostgreSQL в Docker..."
docker-compose up -d

if [ $? -ne 0 ]; then
    echo "❌ Ошибка запуска Docker"
    exit 1
fi

echo "✅ PostgreSQL запущен"
echo ""

# Установка зависимостей бэкенда
echo "📦 Установка зависимостей бэкенда..."
cd server
npm install

if [ $? -ne 0 ]; then
    echo "❌ Ошибка установки зависимостей бэкенда"
    exit 1
fi

echo "✅ Зависимости бэкенда установлены"
echo ""

# Запуск бэкенда в фоне
echo "🚀 Запуск бэкенда..."
npm start > ../backend.log 2>&1 &
BACKEND_PID=$!

echo "✅ Бэкенд запущен (PID: $BACKEND_PID)"
echo ""

# Возврат в корень
cd ..

# Установка зависимостей фронтенда
echo "📦 Установка зависимостей фронтенда..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Ошибка установки зависимостей фронтенда"
    exit 1
fi

echo "✅ Зависимости фронтенда установлены"
echo ""

echo "🎉 Всё готово!"
echo ""
echo "📋 Команды:"
echo "  - Запуск фронтенда: npm run dev"
echo "  - Остановка бэкенда: kill $BACKEND_PID"
echo "  - Остановка PostgreSQL: docker-compose down"
echo "  - Просмотр логов бэкенда: tail -f backend.log"
echo ""
echo "🌐 URLs:"
echo "  - Frontend: http://localhost:5173"
echo "  - Backend API: http://localhost:3001"
echo "  - PostgreSQL: localhost:5432"
echo ""
