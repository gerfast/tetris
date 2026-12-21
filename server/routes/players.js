import express from 'express';
import pool from '../db.js';

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function parseNonNegativeInt(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

// POST /api/players - создать нового игрока
router.post('/', async (req, res) => {
  try {
    const { nickname } = req.body;

    if (!nickname || nickname.trim().length < 2) {
      return res.status(400).json({ 
        error: 'Никнейм должен быть не менее 2 символов' 
      });
    }

    if (nickname.trim().length > 50) {
      return res.status(400).json({ 
        error: 'Никнейм не должен превышать 50 символов' 
      });
    }

    const result = await pool.query(
      'INSERT INTO players (nickname, score, lines, level) VALUES ($1, $2, $3, $4) RETURNING *',
      [nickname.trim(), 0, 0, 0]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating player:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// PUT /api/players/:id - обновить счёт игрока
router.put('/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Некорректный id игрока' });
    }

    const score = parseNonNegativeInt(req.body.score ?? 0);
    const lines = parseNonNegativeInt(req.body.lines ?? 0);
    const level = parseNonNegativeInt(req.body.level ?? 0);
    if (score === null || lines === null || level === null) {
      return res.status(400).json({ error: 'score, lines и level должны быть неотрицательными числами' });
    }

    // Проверяем существование игрока
    const playerCheck = await pool.query('SELECT * FROM players WHERE id = $1', [id]);
    
    if (playerCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Игрок не найден' });
    }

    const currentPlayer = playerCheck.rows[0];

    // Обновляем только если новые значения больше текущих
    const newScore = Math.max(currentPlayer.score, score);
    const newLines = Math.max(currentPlayer.lines, lines);
    const newLevel = Math.max(currentPlayer.level, level);

    const result = await pool.query(
      `UPDATE players 
       SET score = $1, lines = $2, level = $3, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $4 
       RETURNING *`,
      [newScore, newLines, newLevel, id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating player:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// GET /api/players/:id - получить данные игрока
router.get('/:id', async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'Некорректный id игрока' });
    }

    const result = await pool.query('SELECT * FROM players WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Игрок не найден' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error getting player:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// GET /api/leaderboard - получить топ игроков
router.get('/', async (req, res) => {
  try {
    const parsedLimit = parseInt(req.query.limit, 10);
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 20;

    const result = await pool.query(
      'SELECT * FROM players ORDER BY score DESC LIMIT $1',
      [limit]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error getting leaderboard:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
