# Тетрис - Игра с общим рейтингом

Классическая игра Тетрис с облачной базой данных PostgreSQL и общим рейтингом игроков.

## 🏗️ Архитектура

- **Frontend**: React + TypeScript + Vite
- **Backend**: Node.js + Express
- **Database**: PostgreSQL (в Docker)
- **Контейнеризация**: Docker Compose

## 🚀 Быстрый старт

### 1. Запустите PostgreSQL в Docker

```bash
docker-compose up -d
```

Это запустит PostgreSQL на порту 5432 с:
- Database: `tetris`
- User: `postgres`
- Password: `postgres`

### 2. Создайте файл окружения бэкенда

Файл `server/.env` не хранится в репозитории. Скопируйте шаблон:

```bash
cp server/.env.example server/.env
```

Windows (cmd):

```
copy server\.env.example server\.env
```

### 3. Установите зависимости бэкенда

```bash
cd server
npm install
```

### 4. Запустите бэкенд

```bash
cd server
npm start
```

Сервер запустится на `http://localhost:3001`

### 5. Установите зависимости фронтенда

```bash
npm install
```

### 6. Запустите фронтенд

```bash
npm run dev
```

Игра будет доступна на `http://localhost:3000`

> Windows: `start.bat` поднимает PostgreSQL, бэкенд и фронтенд одной командой (нужен созданный `server/.env`).

## 📋 API Endpoints

### POST /api/players
Создать нового игрока
```json
{
  "nickname": "Player1"
}
```

### PUT /api/players/:id
Обновить счёт игрока
```json
{
  "score": 1000,
  "lines": 10,
  "level": 5
}
```

### GET /api/players/:id
Получить данные игрока

### GET /api/players?limit=20
Получить топ игроков (рейтинг)

## 🎮 Управление

- **← →** - Движение фигуры
- **↑** - Поворот фигуры
- **↓** - Ускорить падение
- **Пробел** - Мгновенное падение
- **P** - Пауза

## 🏆 Комбо

- **2 линии** - DOUBLE (x2)
- **3 линии** - TRIPLE (x3)
- **4 линии** - TETRIS! (x4)

## 🐳 Docker команды

```bash
# Запустить PostgreSQL
docker-compose up -d

# Остановить PostgreSQL
docker-compose down

# Посмотреть логи
docker-compose logs -f postgres

# Удалить данные
docker-compose down -v
```

## 🔧 Конфигурация

### Переменные окружения бэкенда (server/.env)

Шаблон лежит в `server/.env.example` — скопируйте его в `server/.env` и при необходимости измените значения.

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=tetris
DB_USER=postgres
DB_PASSWORD=postgres
PORT=3001
```

## 📝 Особенности

- ✅ Общий рейтинг для всех игроков
- ✅ PostgreSQL в Docker
- ✅ REST API
- ✅ Контрастный дизайн (чёрно-белый + неон)
- ✅ Комбо-плашки
- ✅ Плавное увеличение скорости
- ✅ Адаптивный дизайн

## 🛠️ Технологии

- React 18
- TypeScript
- Vite
- Express.js
- PostgreSQL 16
- Docker Compose
