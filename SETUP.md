# 🚀 Инструкция по запуску

## Способ 1: Автоматический запуск (Linux/Mac)

```bash
chmod +x start.sh
./start.sh
```

Затем в новом терминале:
```bash
npm run dev
```

## Способ 2: Ручной запуск

### Шаг 1: Запустите PostgreSQL
```bash
docker-compose up -d
```

### Шаг 2: Запустите бэкенд
```bash
cd server
npm install
npm start
```

### Шаг 3: Запустите фронтенд (в новом терминале)
```bash
npm install
npm run dev
```

## Способ 3: Остановка всех сервисов

```bash
chmod +x stop.sh
./stop.sh
```

## Проверка работы

1. **PostgreSQL**: 
   ```bash
   docker-compose ps
   ```
   Должен показать `tetris-postgres` со статусом `Up`

2. **Бэкенд**: 
   Откройте http://localhost:3001/health
   Должно вернуть: `{"status":"ok","timestamp":"..."}`

3. **Фронтенд**: 
   Откройте http://localhost:5173
   Должна загрузиться игра

## Решение проблем

### PostgreSQL не запускается
```bash
# Остановите и удалите контейнер
docker-compose down -v

# Запустите заново
docker-compose up -d
```

### Бэкенд не подключается к БД
Убедитесь, что PostgreSQL запущен:
```bash
docker-compose ps
```

### Порт 3001 занят
Измените порт в `server/.env`:
```env
PORT=3002
```

И обновите `src/api.ts`:
```typescript
const API_URL = 'http://localhost:3002/api';
```

## Структура проекта

```
.
├── docker-compose.yml      # PostgreSQL в Docker
├── server/                 # Бэкенд
│   ├── index.js           # Express сервер
│   ├── db.js              # Подключение к PostgreSQL
│   ├── routes/
│   │   └── players.js     # API эндпоинты
│   └── .env               # Конфигурация
├── src/                    # Фронтенд
│   ├── App.tsx            # Главный компонент
│   ├── api.ts             # API клиент
│   ├── tetris.ts          # Логика игры
│   └── index.css          # Стили
└── README.md              # Документация
```

## API Endpoints

- `POST /api/players` - создать игрока
- `PUT /api/players/:id` - обновить счёт
- `GET /api/players/:id` - получить игрока
- `GET /api/players?limit=20` - рейтинг

## Технологии

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express
- **Database**: PostgreSQL 16
- **Container**: Docker Compose
