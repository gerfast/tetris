import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'tetris',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

// Инициализация базы данных
export async function initDB() {
  const client = await pool.connect();
  
  try {
    // Создание таблицы игроков
    await client.query(`
      CREATE TABLE IF NOT EXISTS players (
        id SERIAL PRIMARY KEY,
        nickname VARCHAR(50) NOT NULL,
        score INTEGER DEFAULT 0,
        lines INTEGER DEFAULT 0,
        level INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Создание индексов для быстрого поиска
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_players_score ON players(score DESC)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_players_nickname ON players(nickname)
    `);

    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  } finally {
    client.release();
  }
}

export default pool;
