@echo off
docker compose -f "%~dp0docker-compose.yml" up -d
start "tetris-server" /D "%~dp0server" cmd /c npm start
start "tetris-frontend" /D "%~dp0" cmd /c npm run dev

echo PostgreSQL: docker container tetris-postgres on 127.0.0.1:5432
echo Backend:    http://localhost:3001
echo Frontend:   http://localhost:3000