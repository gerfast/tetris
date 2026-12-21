// Логика игры Тетрис

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 18;
export const CELL_SIZE = 30;

// Типы тетромино
export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

// Яркие неоновые цвета для фигур (контраст с чёрно-белой базой)
export const TETROMINO_COLORS: Record<TetrominoType, string> = {
  I: '#00ffff', // Cyan
  O: '#ffff00', // Жёлтый
  T: '#ff00ff', // Пурпурный
  S: '#00ff00', // Зелёный
  Z: '#ff0000', // Красный
  J: '#0066ff', // Синий
  L: '#ff6600', // Оранжевый
};

// Формы тетромино (матрицы вращения)
export const TETROMINO_SHAPES: Record<TetrominoType, number[][][]> = {
  I: [
    [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
    [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
    [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]],
  ],
  O: [
    [[1,1],[1,1]],
    [[1,1],[1,1]],
    [[1,1],[1,1]],
    [[1,1],[1,1]],
  ],
  T: [
    [[0,1,0],[1,1,1],[0,0,0]],
    [[0,1,0],[0,1,1],[0,1,0]],
    [[0,0,0],[1,1,1],[0,1,0]],
    [[0,1,0],[1,1,0],[0,1,0]],
  ],
  S: [
    [[0,1,1],[1,1,0],[0,0,0]],
    [[0,1,0],[0,1,1],[0,0,1]],
    [[0,0,0],[0,1,1],[1,1,0]],
    [[1,0,0],[1,1,0],[0,1,0]],
  ],
  Z: [
    [[1,1,0],[0,1,1],[0,0,0]],
    [[0,0,1],[0,1,1],[0,1,0]],
    [[0,0,0],[1,1,0],[0,1,1]],
    [[0,1,0],[1,1,0],[1,0,0]],
  ],
  J: [
    [[1,0,0],[1,1,1],[0,0,0]],
    [[0,1,1],[0,1,0],[0,1,0]],
    [[0,0,0],[1,1,1],[0,0,1]],
    [[0,1,0],[0,1,0],[1,1,0]],
  ],
  L: [
    [[0,0,1],[1,1,1],[0,0,0]],
    [[0,1,0],[0,1,0],[0,1,1]],
    [[0,0,0],[1,1,1],[1,0,0]],
    [[1,1,0],[0,1,0],[0,1,0]],
  ],
};

export interface Piece {
  type: TetrominoType;
  rotation: number;
  x: number;
  y: number;
}

export type Board = (TetrominoType | null)[][];

// Создание пустого поля
export function createBoard(): Board {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array.from({ length: BOARD_WIDTH }, () => null)
  );
}

// Получение случайной фигуры
export function getRandomPiece(): Piece {
  const types: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  const type = types[Math.floor(Math.random() * types.length)];
  return {
    type,
    rotation: 0,
    x: Math.floor(BOARD_WIDTH / 2) - Math.ceil(TETROMINO_SHAPES[type][0][0].length / 2),
    y: 0,
  };
}

// Получение формы фигуры
export function getPieceShape(piece: Piece): number[][] {
  return TETROMINO_SHAPES[piece.type][piece.rotation];
}

// Проверка коллизии
export function checkCollision(board: Board, piece: Piece): boolean {
  const shape = getPieceShape(piece);
  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col]) {
        const newX = piece.x + col;
        const newY = piece.y + row;
        
        if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
          return true;
        }
        
        if (newY >= 0 && board[newY][newX] !== null) {
          return true;
        }
      }
    }
  }
  return false;
}

// Размещение фигуры на поле
export function placePiece(board: Board, piece: Piece): Board {
  const newBoard = board.map(row => [...row]);
  const shape = getPieceShape(piece);
  
  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col]) {
        const x = piece.x + col;
        const y = piece.y + row;
        if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
          newBoard[y][x] = piece.type;
        }
      }
    }
  }
  
  return newBoard;
}

// Удаление заполненных линий
export function clearLines(board: Board): { newBoard: Board; linesCleared: number } {
  let linesCleared = 0;
  const newBoard = board.filter(row => {
    const isFull = row.every(cell => cell !== null);
    if (isFull) linesCleared++;
    return !isFull;
  });
  
  // Добавляем пустые строки сверху
  while (newBoard.length < BOARD_HEIGHT) {
    newBoard.unshift(Array.from({ length: BOARD_WIDTH }, () => null));
  }
  
  return { newBoard, linesCleared };
}

// Подсчёт очков за линии
export function calculateScore(linesCleared: number, level: number): number {
  const points = [0, 100, 300, 500, 800];
  return (points[linesCleared] || 0) * (level + 1);
}

// Получение скорости падения (мс) - более заметное ускорение
export function getDropInterval(level: number): number {
  // Начинаем с 800мс, каждое уровень вычитает 120мс (было 80мс)
  // Минимум 80мс на высоких уровнях
  return Math.max(80, 800 - level * 120);
}

// Проверка, проиграна ли игра
export function isGameOver(board: Board, piece: Piece): boolean {
  return checkCollision(board, piece);
}
