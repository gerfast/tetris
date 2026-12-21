// API клиент для работы с бэкендом

const API_URL = 'http://localhost:3001/api';

export interface Player {
  id: number;
  nickname: string;
  score: number;
  lines: number;
  level: number;
  created_at: string;
  updated_at: string;
}

// Создать нового игрока
export async function addPlayer(nickname: string): Promise<Player> {
  const response = await fetch(`${API_URL}/players`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ nickname }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Ошибка создания игрока');
  }

  return response.json();
}

// Обновить счёт игрока
export async function updatePlayerScore(
  id: number,
  score: number,
  lines: number,
  level: number
): Promise<Player> {
  const response = await fetch(`${API_URL}/players/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ score, lines, level }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Ошибка обновления игрока');
  }

  return response.json();
}

// Получить топ игроков
export async function getTopPlayers(limit: number = 20): Promise<Player[]> {
  const response = await fetch(`${API_URL}/players?limit=${limit}`);

  if (!response.ok) {
    throw new Error('Ошибка получения рейтинга');
  }

  return response.json();
}

// Получить данные игрока
export async function getPlayer(id: number): Promise<Player> {
  const response = await fetch(`${API_URL}/players/${id}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Игрок не найден');
  }

  return response.json();
}
