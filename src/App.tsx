import { useState, useEffect, useCallback, useRef } from 'react';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  CELL_SIZE,
  TETROMINO_COLORS,
  createBoard,
  getRandomPiece,
  getPieceShape,
  checkCollision,
  placePiece,
  clearLines,
  calculateScore,
  getDropInterval,
  isGameOver,
  type Board,
  type Piece,
  type TetrominoType,
} from './tetris';
import {
  addPlayer,
  updatePlayerScore,
  getTopPlayers,
  type Player,
} from './api';

type GameScreen = 'login' | 'game' | 'leaderboard' | 'gameover';

interface ComboPopup {
  id: number;
  text: string;
  multiplier: number;
  color: string;
}

function App() {
  const [screen, setScreen] = useState<GameScreen>('login');
  const [nickname, setNickname] = useState('');
  const [playerId, setPlayerId] = useState<number | null>(null);
  const [board, setBoard] = useState<Board>(createBoard());
  const [currentPiece, setCurrentPiece] = useState<Piece>(getRandomPiece());
  const [nextPiece, setNextPiece] = useState<Piece>(getRandomPiece());
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [topPlayers, setTopPlayers] = useState<Player[]>([]);
  const [finalScore, setFinalScore] = useState(0);
  const [error, setError] = useState('');
  const [comboPopups, setComboPopups] = useState<ComboPopup[]>([]);

  const gameLoopRef = useRef<number | null>(null);
  const boardRef = useRef(board);
  const currentPieceRef = useRef(currentPiece);
  const nextPieceRef = useRef(nextPiece);
  const isPausedRef = useRef(isPaused);
  const scoreRef = useRef(score);
  const linesRef = useRef(lines);
  const levelRef = useRef(level);
  const popupIdRef = useRef(0);

  useEffect(() => { boardRef.current = board; }, [board]);
  useEffect(() => { currentPieceRef.current = currentPiece; }, [currentPiece]);
  useEffect(() => { nextPieceRef.current = nextPiece; }, [nextPiece]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { linesRef.current = lines; }, [lines]);
  useEffect(() => { levelRef.current = level; }, [level]);

  const loadLeaderboard = useCallback(async () => {
    try {
      const players = await getTopPlayers(20);
      setTopPlayers(players);
    } catch (err) {
      console.error(err);
      setTopPlayers([]);
    }
  }, []);

  // Показать комбо-плашку
  const showCombo = (linesCleared: number) => {
    if (linesCleared >= 2) {
      let text = '';
      let multiplier = 1;
      let color = '#ffffff';

      if (linesCleared === 2) {
        text = 'DOUBLE';
        multiplier = 2;
        color = '#00ffff';
      } else if (linesCleared === 3) {
        text = 'TRIPLE';
        multiplier = 3;
        color = '#ff00ff';
      } else if (linesCleared >= 4) {
        text = 'TETRIS!';
        multiplier = 4;
        color = '#ffff00';
      }

      const newPopup: ComboPopup = {
        id: popupIdRef.current++,
        text,
        multiplier,
        color,
      };

      setComboPopups(prev => [...prev, newPopup]);

      // Удалить плашку через 2 секунды
      setTimeout(() => {
        setComboPopups(prev => prev.filter(p => p.id !== newPopup.id));
      }, 2000);
    }
  };

  const handleLogin = async () => {
    if (!nickname.trim()) {
      setError('Введите никнейм!');
      return;
    }
    if (nickname.trim().length < 2) {
      setError('Никнейм должен быть не менее 2 символов!');
      return;
    }

    try {
      const player = await addPlayer(nickname.trim());
      setPlayerId(player.id);
      startNewGame();
      setScreen('game');
    } catch (err) {
      setError('Ошибка подключения к серверу. Убедитесь, что бэкенд запущен.');
      console.error(err);
    }
  };

  const startNewGame = () => {
    const newBoard = createBoard();
    const first = getRandomPiece();
    const second = getRandomPiece();
    boardRef.current = newBoard;
    currentPieceRef.current = first;
    nextPieceRef.current = second;
    scoreRef.current = 0;
    linesRef.current = 0;
    levelRef.current = 0;
    isPausedRef.current = false;
    setBoard(newBoard);
    setCurrentPiece(first);
    setNextPiece(second);
    setScore(0);
    setLines(0);
    setLevel(0);
    setIsPaused(false);
    setComboPopups([]);
  };

  const togglePause = useCallback(() => {
    isPausedRef.current = !isPausedRef.current;
    setIsPaused(isPausedRef.current);
  }, []);

  const applyPiece = useCallback((piece: Piece) => {
    currentPieceRef.current = piece;
    setCurrentPiece(piece);
  }, []);

  const lockPiece = useCallback((piece: Piece) => {
    const placed = placePiece(boardRef.current, piece);
    const { newBoard: clearedBoard, linesCleared } = clearLines(placed);

    if (linesCleared > 0) {
      const newLines = linesRef.current + linesCleared;
      const newLevel = Math.floor(newLines / 10);
      const newScore = scoreRef.current + calculateScore(linesCleared, levelRef.current);

      linesRef.current = newLines;
      levelRef.current = newLevel;
      scoreRef.current = newScore;
      setLines(newLines);
      setLevel(newLevel);
      setScore(newScore);

      showCombo(linesCleared);
    }

    boardRef.current = clearedBoard;
    setBoard(clearedBoard);

    const next = nextPieceRef.current;

    if (isGameOver(clearedBoard, next)) {
      setFinalScore(scoreRef.current);
      setScreen('gameover');
      return;
    }

    const newNext = getRandomPiece();
    nextPieceRef.current = newNext;
    currentPieceRef.current = next;
    setCurrentPiece(next);
    setNextPiece(newNext);
  }, []);

  const moveDown = useCallback(() => {
    if (isPausedRef.current) return;

    const piece = currentPieceRef.current;
    const movedPiece = { ...piece, y: piece.y + 1 };

    if (!checkCollision(boardRef.current, movedPiece)) {
      applyPiece(movedPiece);
    } else {
      lockPiece(piece);
    }
  }, [applyPiece, lockPiece]);

  const moveHorizontal = useCallback((dx: number) => {
    if (isPausedRef.current) return;
    const piece = currentPieceRef.current;
    const moved = { ...piece, x: piece.x + dx };
    if (!checkCollision(boardRef.current, moved)) {
      applyPiece(moved);
    }
  }, [applyPiece]);

  const rotatePiece = useCallback(() => {
    if (isPausedRef.current) return;
    const piece = currentPieceRef.current;
    const rotated = { ...piece, rotation: (piece.rotation + 1) % 4 };
    if (!checkCollision(boardRef.current, rotated)) {
      applyPiece(rotated);
    }
  }, [applyPiece]);

  const hardDrop = useCallback(() => {
    if (isPausedRef.current) return;
    const piece = currentPieceRef.current;
    let dropped = { ...piece };
    while (!checkCollision(boardRef.current, { ...dropped, y: dropped.y + 1 })) {
      dropped = { ...dropped, y: dropped.y + 1 };
    }
    lockPiece(dropped);
  }, [lockPiece]);

  useEffect(() => {
    if (screen !== 'game') return;

    const interval = getDropInterval(level);
    gameLoopRef.current = window.setInterval(() => {
      moveDown();
    }, interval);

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [screen, level, moveDown]);

  useEffect(() => {
    if (screen !== 'game') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          moveHorizontal(-1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          moveHorizontal(1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          moveDown();
          break;
        case 'ArrowUp':
          e.preventDefault();
          rotatePiece();
          break;
        case ' ':
          e.preventDefault();
          hardDrop();
          break;
        case 'p':
        case 'P':
        case 'з':
        case 'З':
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, moveDown, moveHorizontal, rotatePiece, hardDrop, togglePause]);

  useEffect(() => {
    if (screen === 'gameover' && playerId) {
      updatePlayerScore(playerId, finalScore, lines, level).catch(console.error);
    }
  }, [screen, playerId, finalScore, lines, level]);

  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);
    const shape = getPieceShape(currentPiece);

    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const x = currentPiece.x + col;
          const y = currentPiece.y + row;
          if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
            displayBoard[y][x] = currentPiece.type;
          }
        }
      }
    }

    let ghostY = currentPiece.y;
    while (!checkCollision(board, { ...currentPiece, y: ghostY + 1 })) {
      ghostY++;
    }
    if (ghostY !== currentPiece.y) {
      for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
          if (shape[row][col]) {
            const x = currentPiece.x + col;
            const y = ghostY + row;
            if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH && !displayBoard[y][x]) {
              displayBoard[y][x] = ('ghost_' + currentPiece.type) as any;
            }
          }
        }
      }
    }

    return displayBoard;
  };

  const renderNextPiece = () => {
    const shape = getPieceShape(nextPiece);
    const size = 22;
    return (
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: `repeat(${shape[0].length}, ${size}px)`, 
        gap: '2px',
        padding: '10px',
        background: '#000000',
        borderRadius: '8px',
        border: '2px solid #ffffff',
      }}>
        {shape.map((row, rowIdx) =>
          row.map((cell, colIdx) => (
            <div
              key={`${rowIdx}-${colIdx}`}
              style={{
                width: size,
                height: size,
                backgroundColor: cell ? TETROMINO_COLORS[nextPiece.type] : 'transparent',
                border: cell ? '2px solid #ffffff' : 'none',
                borderRadius: '2px',
              }}
            />
          ))
        )}
      </div>
    );
  };

  // Экран входа
  if (screen === 'login') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#000000',
        color: '#ffffff',
        padding: '20px',
      }}>
        <div style={{
          background: '#000000',
          borderRadius: '0',
          padding: '50px',
          border: '3px solid #ffffff',
          textAlign: 'center',
          maxWidth: '450px',
          width: '100%',
          boxShadow: '8px 8px 0px #ffffff',
        }}>
          <h1 style={{
            fontSize: '4rem',
            marginBottom: '15px',
            color: '#ffffff',
            fontWeight: '900',
            letterSpacing: '-2px',
            textTransform: 'uppercase',
          }}>
            ТЕТРИС
          </h1>
          <p style={{ 
            color: '#888888', 
            marginBottom: '40px', 
            fontSize: '1rem',
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: '2px',
          }}>
            Classic Arcade
          </p>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '12px', 
              color: '#ffffff', 
              fontSize: '0.95rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>
              Ваш никнейм
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => { setNickname(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              placeholder="Введите никнейм..."
              maxLength={20}
              style={{
                width: '100%',
                padding: '16px 20px',
                borderRadius: '0',
                border: '3px solid #ffffff',
                background: '#000000',
                color: '#ffffff',
                fontSize: '1.05rem',
                outline: 'none',
                boxSizing: 'border-box',
                fontWeight: '600',
              }}
            />
          </div>

          {error && (
            <p style={{ 
              color: '#ff0000', 
              marginBottom: '20px', 
              fontSize: '0.9rem',
              background: '#000000',
              padding: '12px',
              border: '2px solid #ff0000',
              fontWeight: '700',
              textTransform: 'uppercase',
            }}>
              {error}
            </p>
          )}

          <button
            onClick={handleLogin}
            style={{
              width: '100%',
              padding: '18px',
              borderRadius: '0',
              border: '3px solid #ffffff',
              background: '#ffffff',
              color: '#000000',
              fontSize: '1.15rem',
              fontWeight: '900',
              cursor: 'pointer',
              marginBottom: '15px',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#000000';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.color = '#000000';
            }}
          >
            ▶ Начать игру
          </button>

          <button
            onClick={async () => { await loadLeaderboard(); setScreen('leaderboard'); }}
            style={{
              width: '100%',
              padding: '18px',
              borderRadius: '0',
              border: '3px solid #ffffff',
              background: '#000000',
              color: '#ffffff',
              fontSize: '1.05rem',
              fontWeight: '700',
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.color = '#000000';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#000000';
              e.currentTarget.style.color = '#ffffff';
            }}
          >
            🏆 Рейтинг
          </button>
        </div>
      </div>
    );
  }

  // Экран рейтинга
  if (screen === 'leaderboard') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        minHeight: '100vh',
        background: '#000000',
        color: '#ffffff',
        padding: '20px',
      }}>
        <div style={{
          background: '#000000',
          borderRadius: '0',
          padding: '40px',
          border: '3px solid #ffffff',
          maxWidth: '700px',
          width: '100%',
          boxShadow: '8px 8px 0px #ffffff',
        }}>
          <h2 style={{
            textAlign: 'center',
            fontSize: '2.5rem',
            marginBottom: '30px',
            color: '#ffffff',
            fontWeight: '900',
            textTransform: 'uppercase',
            letterSpacing: '2px',
          }}>
            🏆 Рейтинг
          </h2>

          {topPlayers.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              color: '#888888', 
              padding: '60px 0',
              fontSize: '1.1rem',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '15px' }}>🎮</div>
              Пока нет игроков
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '3px solid #ffffff' }}>
                    <th style={{ 
                      padding: '12px 16px', 
                      textAlign: 'left', 
                      color: '#ffffff', 
                      fontSize: '0.9rem',
                      fontWeight: '900',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}>#</th>
                    <th style={{ 
                      padding: '12px 16px', 
                      textAlign: 'left', 
                      color: '#ffffff', 
                      fontSize: '0.9rem',
                      fontWeight: '900',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}>Никнейм</th>
                    <th style={{ 
                      padding: '12px 16px', 
                      textAlign: 'right', 
                      color: '#ffffff', 
                      fontSize: '0.9rem',
                      fontWeight: '900',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}>Очки</th>
                    <th style={{ 
                      padding: '12px 16px', 
                      textAlign: 'right', 
                      color: '#ffffff', 
                      fontSize: '0.9rem',
                      fontWeight: '900',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}>Линии</th>
                    <th style={{ 
                      padding: '12px 16px', 
                      textAlign: 'right', 
                      color: '#ffffff', 
                      fontSize: '0.9rem',
                      fontWeight: '900',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                    }}>Уровень</th>
                  </tr>
                </thead>
                <tbody>
                  {topPlayers.map((player, idx) => (
                    <tr
                      key={player.id}
                      style={{
                        borderBottom: '1px solid #333333',
                      }}
                    >
                      <td style={{ 
                        padding: '16px', 
                        fontWeight: '900',
                        fontSize: '1.2rem',
                        color: idx < 3 ? '#ffff00' : '#ffffff',
                      }}>
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                      </td>
                      <td style={{ 
                        padding: '16px', 
                        fontWeight: '700',
                        fontSize: '1.05rem',
                      }}>
                        {player.nickname}
                      </td>
                      <td style={{ 
                        padding: '16px', 
                        textAlign: 'right',
                        color: '#00ffff',
                        fontWeight: '900',
                        fontSize: '1.1rem',
                      }}>
                        {player.score.toLocaleString()}
                      </td>
                      <td style={{ 
                        padding: '16px', 
                        textAlign: 'right',
                        color: '#ffffff',
                        fontWeight: '600',
                      }}>
                        {player.lines}
                      </td>
                      <td style={{ 
                        padding: '16px', 
                        textAlign: 'right',
                        color: '#ffffff',
                        fontWeight: '600',
                      }}>
                        {player.level}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ marginTop: '30px', display: 'flex', gap: '12px' }}>
            <button
              onClick={() => setScreen('login')}
              style={{
                flex: 1,
                padding: '16px',
                borderRadius: '0',
                border: '3px solid #ffffff',
                background: '#000000',
                color: '#ffffff',
                fontSize: '1rem',
                fontWeight: '700',
                cursor: 'pointer',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                transition: 'all 0.2s',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.color = '#000000';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = '#000000';
                e.currentTarget.style.color = '#ffffff';
              }}
            >
              ← Назад
            </button>
            <button
              onClick={async () => { await loadLeaderboard(); }}
              style={{
                flex: 1,
                padding: '16px',
                borderRadius: '0',
                border: '3px solid #ffffff',
                background: '#ffffff',
                color: '#000000',
                fontSize: '1rem',
                fontWeight: '900',
                cursor: 'pointer',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                transition: 'all 0.2s',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = '#000000';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = '#ffffff';
                e.currentTarget.style.color = '#000000';
              }}
            >
              🔄 Обновить
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Экран Game Over
  if (screen === 'gameover') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#000000',
        color: '#ffffff',
        padding: '20px',
      }}>
        <div style={{
          background: '#000000',
          borderRadius: '0',
          padding: '50px',
          border: '3px solid #ffffff',
          textAlign: 'center',
          maxWidth: '450px',
          width: '100%',
          boxShadow: '8px 8px 0px #ffffff',
        }}>
          <h2 style={{
            fontSize: '3rem',
            marginBottom: '15px',
            color: '#ff0000',
            fontWeight: '900',
            textTransform: 'uppercase',
            letterSpacing: '2px',
          }}>
            GAME OVER
          </h2>
          <p style={{ 
            color: '#888888', 
            marginBottom: '30px',
            fontSize: '1.05rem',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}>
            Игрок: <strong style={{ color: '#ffffff', fontWeight: '900' }}>{nickname}</strong>
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '15px',
            marginBottom: '35px',
          }}>
            <div style={{
              background: '#000000',
              padding: '20px',
              border: '3px solid #00ffff',
            }}>
              <div style={{ 
                fontSize: '1.8rem', 
                fontWeight: '900', 
                color: '#00ffff',
              }}>
                {finalScore.toLocaleString()}
              </div>
              <div style={{ 
                fontSize: '0.85rem', 
                color: '#888888',
                marginTop: '5px',
                fontWeight: '700',
                textTransform: 'uppercase',
              }}>Очки</div>
            </div>
            <div style={{
              background: '#000000',
              padding: '20px',
              border: '3px solid #ff00ff',
            }}>
              <div style={{ 
                fontSize: '1.8rem', 
                fontWeight: '900', 
                color: '#ff00ff',
              }}>
                {lines}
              </div>
              <div style={{ 
                fontSize: '0.85rem', 
                color: '#888888',
                marginTop: '5px',
                fontWeight: '700',
                textTransform: 'uppercase',
              }}>Линии</div>
            </div>
            <div style={{
              background: '#000000',
              padding: '20px',
              border: '3px solid #ffff00',
            }}>
              <div style={{ 
                fontSize: '1.8rem', 
                fontWeight: '900', 
                color: '#ffff00',
              }}>
                {level}
              </div>
              <div style={{ 
                fontSize: '0.85rem', 
                color: '#888888',
                marginTop: '5px',
                fontWeight: '700',
                textTransform: 'uppercase',
              }}>Уровень</div>
            </div>
          </div>

          <button
            onClick={() => { startNewGame(); setScreen('game'); }}
            style={{
              width: '100%',
              padding: '18px',
              borderRadius: '0',
              border: '3px solid #ffffff',
              background: '#ffffff',
              color: '#000000',
              fontSize: '1.15rem',
              fontWeight: '900',
              cursor: 'pointer',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '2px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#000000';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.color = '#000000';
            }}
          >
            ▶ Играть снова
          </button>
          <button
            onClick={async () => { await loadLeaderboard(); setScreen('leaderboard'); }}
            style={{
              width: '100%',
              padding: '18px',
              borderRadius: '0',
              border: '3px solid #ffffff',
              background: '#000000',
              color: '#ffffff',
              fontSize: '1.05rem',
              fontWeight: '700',
              cursor: 'pointer',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.color = '#000000';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#000000';
              e.currentTarget.style.color = '#ffffff';
            }}
          >
            🏆 Рейтинг
          </button>
          <button
            onClick={() => { setPlayerId(null); setNickname(''); setScreen('login'); }}
            style={{
              width: '100%',
              padding: '18px',
              borderRadius: '0',
              border: '3px solid #ffffff',
              background: '#000000',
              color: '#ffffff',
              fontSize: '1.05rem',
              fontWeight: '700',
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              transition: 'all 0.2s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#ffffff';
              e.currentTarget.style.color = '#000000';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = '#000000';
              e.currentTarget.style.color = '#ffffff';
            }}
          >
            ✕ Выйти
          </button>
        </div>
      </div>
    );
  }

  // Экран игры
  const displayBoard = renderBoard();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      minHeight: '100vh',
      background: '#000000',
      color: '#ffffff',
      padding: '15px',
      position: 'relative',
    }}>
      {/* Комбо-плашки */}
      {comboPopups.map((popup) => (
        <div
          key={popup.id}
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 1000,
            animation: 'comboFadeIn 0.3s ease-out, comboFadeOut 0.5s ease-in 1.5s forwards',
            pointerEvents: 'none',
          }}
        >
          <div style={{
            background: '#000000',
            border: `4px solid ${popup.color}`,
            padding: '30px 60px',
            textAlign: 'center',
            boxShadow: `0 0 40px ${popup.color}`,
          }}>
            <div style={{
              fontSize: '3rem',
              fontWeight: '900',
              color: popup.color,
              textTransform: 'uppercase',
              letterSpacing: '3px',
              textShadow: `0 0 20px ${popup.color}`,
            }}>
              {popup.text}
            </div>
            <div style={{
              fontSize: '2rem',
              fontWeight: '900',
              color: '#ffffff',
              marginTop: '10px',
            }}>
              x{popup.multiplier}
            </div>
          </div>
        </div>
      ))}

      {/* Верхняя панель */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        maxWidth: '750px',
        marginBottom: '15px',
        padding: '15px 20px',
        background: '#000000',
        border: '3px solid #ffffff',
        boxSizing: 'border-box',
      }}>
        <div style={{ 
          fontSize: '1rem',
          fontWeight: '700',
          textTransform: 'uppercase',
          letterSpacing: '1px',
        }}>
          <span style={{ color: '#888888' }}>Игрок:</span>{' '}
          <strong style={{ color: '#ffffff' }}>{nickname}</strong>
        </div>
        <button
          onClick={togglePause}
          style={{
            padding: '10px 20px',
            borderRadius: '0',
            border: '3px solid #ffffff',
            background: isPaused ? '#ffffff' : '#000000',
            color: isPaused ? '#000000' : '#ffffff',
            cursor: 'pointer',
            fontSize: '0.95rem',
            fontWeight: '900',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            transition: 'all 0.2s',
          }}
        >
          {isPaused ? '▶ Играть' : '⏸ Пауза'}
        </button>
      </div>

      {/* Игровое поле и информация */}
      <div style={{ display: 'flex', gap: '25px', alignItems: 'flex-start' }}>
        {/* Игровое поле */}
        <div style={{ position: 'relative' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${BOARD_WIDTH}, ${CELL_SIZE}px)`,
              gridTemplateRows: `repeat(${BOARD_HEIGHT}, ${CELL_SIZE}px)`,
              gap: '1px',
              background: '#000000',
              border: '3px solid #ffffff',
              padding: '2px',
            }}
          >
            {displayBoard.map((row, rowIdx) =>
              row.map((cell, colIdx) => {
                const isGhost = typeof cell === 'string' && cell.startsWith('ghost_');
                const type = isGhost ? (cell.replace('ghost_', '') as TetrominoType) : cell as TetrominoType | null;
                const color = type ? TETROMINO_COLORS[type] : 'transparent';

                return (
                  <div
                    key={`${rowIdx}-${colIdx}`}
                    style={{
                      width: CELL_SIZE,
                      height: CELL_SIZE,
                      backgroundColor: isGhost
                        ? 'transparent'
                        : cell
                        ? color
                        : 'transparent',
                      border: cell
                        ? isGhost
                          ? `2px dashed ${color}`
                          : '2px solid #ffffff'
                        : '1px solid #222222',
                    }}
                  />
                );
              })
            )}
          </div>

          {/* Оверлей паузы */}
          {isPaused && (
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.9)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.5rem',
              fontWeight: '900',
              color: '#ffffff',
              textTransform: 'uppercase',
              letterSpacing: '3px',
            }}>
              ⏸ ПАУЗА
            </div>
          )}
        </div>

        {/* Боковая панель */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', minWidth: '160px' }}>
          {/* Следующая фигура */}
          <div style={{
            background: '#000000',
            padding: '20px',
            textAlign: 'center',
            border: '3px solid #ffffff',
          }}>
            <div style={{ 
              fontSize: '0.85rem', 
              color: '#888888', 
              marginBottom: '12px',
              fontWeight: '900',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>Следующая</div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              {renderNextPiece()}
            </div>
          </div>

          {/* Очки */}
          <div style={{
            background: '#000000',
            padding: '20px',
            textAlign: 'center',
            border: '3px solid #00ffff',
          }}>
            <div style={{ 
              fontSize: '0.85rem', 
              color: '#888888',
              fontWeight: '900',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>Очки</div>
            <div style={{ 
              fontSize: '1.8rem', 
              fontWeight: '900', 
              color: '#00ffff',
              marginTop: '5px',
            }}>
              {score.toLocaleString()}
            </div>
          </div>

          {/* Линии */}
          <div style={{
            background: '#000000',
            padding: '20px',
            textAlign: 'center',
            border: '3px solid #ff00ff',
          }}>
            <div style={{ 
              fontSize: '0.85rem', 
              color: '#888888',
              fontWeight: '900',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>Линии</div>
            <div style={{ 
              fontSize: '1.5rem', 
              fontWeight: '900', 
              color: '#ff00ff',
              marginTop: '5px',
            }}>
              {lines}
            </div>
          </div>

          {/* Уровень */}
          <div style={{
            background: '#000000',
            padding: '20px',
            textAlign: 'center',
            border: '3px solid #ffff00',
          }}>
            <div style={{ 
              fontSize: '0.85rem', 
              color: '#888888',
              fontWeight: '900',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>Уровень</div>
            <div style={{ 
              fontSize: '1.5rem', 
              fontWeight: '900', 
              color: '#ffff00',
              marginTop: '5px',
            }}>
              {level}
            </div>
          </div>

          {/* Управление */}
          <div style={{
            background: '#000000',
            padding: '15px',
            fontSize: '0.8rem',
            color: '#888888',
            lineHeight: '2',
            border: '2px solid #333333',
            fontWeight: '600',
          }}>
            <div>← → Движение</div>
            <div>↑ Поворот</div>
            <div>↓ Ускорить</div>
            <div>Пробел - Бросить</div>
            <div>P - Пауза</div>
          </div>
        </div>
      </div>

      {/* Мобильные кнопки управления */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginTop: '20px',
        flexWrap: 'wrap',
        justifyContent: 'center',
      }}>
        <button
          onTouchStart={(e) => { e.preventDefault(); moveHorizontal(-1); }}
          onClick={() => moveHorizontal(-1)}
          style={{
            width: '60px', height: '60px',
            border: '3px solid #ffffff',
            background: '#000000', color: '#ffffff',
            fontSize: '1.5rem', cursor: 'pointer',
            fontWeight: '900',
          }}
        >
          ←
        </button>
        <button
          onTouchStart={(e) => { e.preventDefault(); rotatePiece(); }}
          onClick={rotatePiece}
          style={{
            width: '60px', height: '60px',
            border: '3px solid #ffffff',
            background: '#000000', color: '#ffffff',
            fontSize: '1.5rem', cursor: 'pointer',
            fontWeight: '900',
          }}
        >
          ↑
        </button>
        <button
          onTouchStart={(e) => { e.preventDefault(); moveDown(); }}
          onClick={moveDown}
          style={{
            width: '60px', height: '60px',
            border: '3px solid #ffffff',
            background: '#000000', color: '#ffffff',
            fontSize: '1.5rem', cursor: 'pointer',
            fontWeight: '900',
          }}
        >
          ↓
        </button>
        <button
          onTouchStart={(e) => { e.preventDefault(); moveHorizontal(1); }}
          onClick={() => moveHorizontal(1)}
          style={{
            width: '60px', height: '60px',
            border: '3px solid #ffffff',
            background: '#000000', color: '#ffffff',
            fontSize: '1.5rem', cursor: 'pointer',
            fontWeight: '900',
          }}
        >
          →
        </button>
        <button
          onTouchStart={(e) => { e.preventDefault(); hardDrop(); }}
          onClick={hardDrop}
          style={{
            width: '80px', height: '60px',
            border: '3px solid #ffffff',
            background: '#ffffff', color: '#000000',
            fontSize: '0.95rem', fontWeight: '900', cursor: 'pointer',
            textTransform: 'uppercase',
            letterSpacing: '1px',
          }}
        >
          DROP
        </button>
      </div>
    </div>
  );
}

export default App;
