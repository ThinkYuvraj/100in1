import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flag, RotateCcw, Undo2 } from 'lucide-react';
import { GameProps } from './types';
import { playSound } from '../utils/sound';

// 21-22: 2048 Classic (4x4) & Mega (5x5)
export const Game2048: React.FC<GameProps> = ({ game, onScore }) => {
  const size = game.variant === '5x5' ? 5 : 4;
  const [board, setBoard] = useState<number[][]>([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const addTile = (grid: number[][]) => {
    const empties: [number, number][] = [];
    grid.forEach((row, r) => row.forEach((v, c) => v === 0 && empties.push([r, c])));
    if (!empties.length) return grid;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    const next = grid.map((row) => [...row]);
    next[r][c] = Math.random() < 0.9 ? 2 : 4;
    return next;
  };

  const init = useCallback(() => {
    let g = Array.from({ length: size }, () => Array(size).fill(0));
    g = addTile(addTile(g));
    setBoard(g);
    setScore(0);
    setGameOver(false);
  }, [size]);

  useEffect(() => {
    init();
  }, [init]);

  const canMove = (g: number[][]) => {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (g[r][c] === 0) return true;
        if (r + 1 < size && g[r][c] === g[r + 1][c]) return true;
        if (c + 1 < size && g[r][c] === g[r][c + 1]) return true;
      }
    }
    return false;
  };

  const slideRow = (row: number[]) => {
    const filtered = row.filter((v) => v !== 0);
    const out: number[] = [];
    let gained = 0;
    for (let i = 0; i < filtered.length; i++) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const merged = filtered[i] * 2;
        out.push(merged);
        gained += merged;
        i++;
      } else {
        out.push(filtered[i]);
      }
    }
    while (out.length < size) out.push(0);
    return { out, gained };
  };

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (gameOver || board.length === 0) return;
      let changed = false;
      let gained = 0;
      let next = board.map((r) => [...r]);

      const rotateCW = (m: number[][]) =>
        m[0].map((_, c) => m.map((_, r) => m[size - 1 - r][c]));

      const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      for (let i = 0; i < rotations; i++) next = rotateCW(next);

      next = next.map((row) => {
        const res = slideRow(row);
        if (res.out.some((v, idx) => v !== row[idx])) changed = true;
        gained += res.gained;
        return res.out;
      });

      for (let i = 0; i < (4 - rotations) % 4; i++) next = rotateCW(next);

      if (!changed) return;
      next = addTile(next);
      const nextScore = score + gained;
      setBoard(next);
      setScore(nextScore);
      playSound(gained > 0 ? 'score' : 'move');
      onScore(nextScore);

      if (!canMove(next)) {
        setGameOver(true);
        playSound('lose');
      }
    },
    [board, gameOver, onScore, score, size]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        move('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        move('right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        move('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        move('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const tileColor = (v: number) => {
    const map: Record<number, string> = {
      0: 'bg-slate-200/70 text-transparent',
      2: 'bg-amber-50 text-slate-900',
      4: 'bg-amber-100 text-slate-900',
      8: 'bg-orange-300 text-white',
      16: 'bg-orange-400 text-white',
      32: 'bg-rose-400 text-white',
      64: 'bg-rose-600 text-white',
      128: 'bg-amber-400 text-slate-950',
      256: 'bg-amber-500 text-white',
      512: 'bg-emerald-500 text-white',
      1024: 'bg-emerald-600 text-white',
      2048: 'bg-slate-900 text-amber-300',
    };
    return map[v] ?? 'bg-slate-950 text-amber-200';
  };

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>
          Score: <strong className="font-mono tabular-nums text-slate-900">{score}</strong>
        </span>
        <button
          type="button"
          onClick={init}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
        >
          New Board
        </button>
      </div>

      <div
        className="w-full bg-slate-300 p-3 rounded-2xl grid gap-2.5 relative"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.flat().map((v, idx) => (
          <div
            key={idx}
            className={`aspect-square rounded-xl flex items-center justify-center font-bold font-mono tabular-nums transition-colors ${
              size === 5 ? 'text-lg' : 'text-xl sm:text-2xl'
            } ${tileColor(v)}`}
          >
            {v || ''}
          </div>
        ))}
        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/75 rounded-2xl flex flex-col items-center justify-center text-white p-4">
            <h3 className="text-xl font-bold font-display mb-1">No Moves Left</h3>
            <p className="text-sm text-slate-200 mb-3">Final Score: {score}</p>
            <button
              type="button"
              onClick={init}
              className="px-4 py-2 bg-amber-400 text-slate-950 font-semibold rounded-lg cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button type="button" onClick={() => move('up')} aria-label="Slide Up" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowUp className="w-4 h-4" /></button>
        <div />
        <button type="button" onClick={() => move('left')} aria-label="Slide Left" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
        <button type="button" onClick={() => move('down')} aria-label="Slide Down" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowDown className="w-4 h-4" /></button>
        <button type="button" onClick={() => move('right')} aria-label="Slide Right" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
};

// 23-24: Tetris (Tetromino & Pentomino)
const TETROMINOES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
];

const PENTOMINOES = [
  [[1, 1, 1, 1, 1]],
  [[1, 1, 1], [0, 1, 0], [0, 1, 0]],
  [[1, 1, 0], [0, 1, 1], [0, 0, 1]],
  [[1, 0, 1], [1, 1, 1]],
  [[1, 1, 1], [1, 0, 0], [1, 0, 0]],
  [[0, 1, 0], [1, 1, 1], [0, 1, 0]],
  [[1, 1], [1, 1], [1, 0]],
];

const BLOCK_COLORS = ['#38BDF8', '#F59E0B', '#A855F7', '#3B82F6', '#F97316', '#10B981', '#EF4444'];

export const TetrisGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isPento = game.variant === 'pentomino';
  const COLS = isPento ? 12 : 10;
  const ROWS = 18;
  const SHAPES = isPento ? PENTOMINOES : TETROMINOES;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef({
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(0)),
    piece: { shape: SHAPES[0], color: 1, x: 3, y: 0 },
    score: 0,
    lines: 0,
    over: false,
  });

  const spawnPiece = () => {
    const idx = Math.floor(Math.random() * SHAPES.length);
    return {
      shape: SHAPES[idx].map((r) => [...r]),
      color: idx + 1,
      x: Math.floor((COLS - SHAPES[idx][0].length) / 2),
      y: 0,
    };
  };

  const collides = (board: number[][], shape: number[][], px: number, py: number) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx] !== 0) return true;
      }
    }
    return false;
  };

  const init = useCallback(() => {
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    stateRef.current = {
      board,
      piece: spawnPiece(),
      score: 0,
      lines: 0,
      over: false,
    };
    setScore(0);
    setLines(0);
    setGameOver(false);
    playSound('click');
  }, [COLS, ROWS]);

  useEffect(() => {
    init();
  }, [init]);

  const lockAndClear = useCallback(() => {
    const s = stateRef.current;
    for (let r = 0; r < s.piece.shape.length; r++) {
      for (let c = 0; c < s.piece.shape[r].length; c++) {
        if (s.piece.shape[r][c] && s.piece.y + r >= 0) {
          s.board[s.piece.y + r][s.piece.x + c] = s.piece.color;
        }
      }
    }
    let cleared = 0;
    const kept = s.board.filter((row) => {
      if (row.every((v) => v !== 0)) {
        cleared++;
        return false;
      }
      return true;
    });
    while (kept.length < ROWS) kept.unshift(Array(COLS).fill(0));
    s.board = kept;

    if (cleared > 0) {
      s.lines += cleared;
      s.score += cleared * cleared * 100;
      setLines(s.lines);
      setScore(s.score);
      playSound('score');
      onScore(s.score);
    } else {
      playSound('move');
    }

    const next = spawnPiece();
    if (collides(s.board, next.shape, next.x, next.y)) {
      s.over = true;
      setGameOver(true);
      playSound('lose');
      onScore(s.score);
    } else {
      s.piece = next;
    }
  }, [COLS, ROWS, onScore]);

  const movePiece = useCallback(
    (dx: number, dy: number) => {
      const s = stateRef.current;
      if (s.over) return;
      if (!collides(s.board, s.piece.shape, s.piece.x + dx, s.piece.y + dy)) {
        s.piece.x += dx;
        s.piece.y += dy;
      } else if (dy > 0) {
        lockAndClear();
      }
    },
    [lockAndClear]
  );

  const rotate = useCallback(() => {
    const s = stateRef.current;
    if (s.over) return;
    const rotated = s.piece.shape[0].map((_, c) =>
      s.piece.shape.map((_, r) => s.piece.shape[s.piece.shape.length - 1 - r][c])
    );
    if (!collides(s.board, rotated, s.piece.x, s.piece.y)) {
      s.piece.shape = rotated;
      playSound('flip');
    }
  }, []);

  const hardDrop = useCallback(() => {
    const s = stateRef.current;
    if (s.over) return;
    while (!collides(s.board, s.piece.shape, s.piece.x, s.piece.y + 1)) {
      s.piece.y += 1;
    }
    lockAndClear();
  }, [lockAndClear]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        movePiece(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        movePiece(1, 0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        movePiece(0, 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        rotate();
      } else if (e.code === 'Space') {
        e.preventDefault();
        hardDrop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hardDrop, movePiece, rotate]);

  useEffect(() => {
    const dropTick = setInterval(() => {
      movePiece(0, 1);
    }, 480);

    const canvas = canvasRef.current;
    if (!canvas) return () => clearInterval(dropTick);
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => clearInterval(dropTick);

    let raf = 0;
    const cell = 24;
    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * cell);
        ctx.lineTo(COLS * cell, r * cell);
        ctx.stroke();
      }
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cell, 0);
        ctx.lineTo(c * cell, ROWS * cell);
        ctx.stroke();
      }

      // Locked
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (s.board[r][c]) {
            ctx.fillStyle = BLOCK_COLORS[(s.board[r][c] - 1) % BLOCK_COLORS.length];
            ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
          }
        }
      }

      // Ghost
      let gy = s.piece.y;
      while (!collides(s.board, s.piece.shape, s.piece.x, gy + 1)) gy++;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (let r = 0; r < s.piece.shape.length; r++) {
        for (let c = 0; c < s.piece.shape[r].length; c++) {
          if (s.piece.shape[r][c]) {
            ctx.fillRect((s.piece.x + c) * cell + 2, (gy + r) * cell + 2, cell - 4, cell - 4);
          }
        }
      }

      // Active piece
      ctx.fillStyle = BLOCK_COLORS[(s.piece.color - 1) % BLOCK_COLORS.length];
      for (let r = 0; r < s.piece.shape.length; r++) {
        for (let c = 0; c < s.piece.shape[r].length; c++) {
          if (s.piece.shape[r][c]) {
            ctx.fillRect((s.piece.x + c) * cell + 1, (s.piece.y + r) * cell + 1, cell - 2, cell - 2);
          }
        }
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      clearInterval(dropTick);
      cancelAnimationFrame(raf);
    };
  }, [COLS, ROWS, movePiece]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-6 bg-white border border-slate-200 rounded-xl px-5 py-2.5 text-sm">
        <span>Score: <strong className="font-mono tabular-nums">{score}</strong></span>
        <span>Lines: <strong className="font-mono tabular-nums">{lines}</strong></span>
        <button type="button" onClick={init} className="text-xs px-3 py-1 bg-slate-100 rounded-lg cursor-pointer hover:bg-slate-200">
          Reset
        </button>
      </div>

      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
        <canvas ref={canvasRef} width={COLS * 24} height={ROWS * 24} className="block" />
        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center text-white p-4 text-center">
            <h3 className="text-xl font-bold font-display mb-1">Stack Overflow</h3>
            <p className="text-sm text-slate-300 mb-3">Final Score: {score}</p>
            <button type="button" onClick={init} className="px-4 py-2 bg-amber-400 text-slate-950 font-semibold rounded-lg cursor-pointer">
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => movePiece(-1, 0)} className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm cursor-pointer">Left</button>
        <button type="button" onClick={rotate} className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm cursor-pointer">Rotate</button>
        <button type="button" onClick={() => movePiece(1, 0)} className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-sm cursor-pointer">Right</button>
        <button type="button" onClick={hardDrop} className="px-3.5 py-2 bg-slate-900 text-white rounded-lg text-sm cursor-pointer">Drop</button>
      </div>
    </div>
  );
};

// 25-26: Minesweeper 9x9 & 12x12
interface MineCell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

export const MinesweeperGame: React.FC<GameProps> = ({ game, onScore }) => {
  const size = game.variant === '12x12' ? 12 : 9;
  const mineCount = game.variant === '12x12' ? 24 : 10;

  const [grid, setGrid] = useState<MineCell[][]>([]);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'READY' | 'PLAYING' | 'WON' | 'LOST'>('READY');
  const [seconds, setSeconds] = useState(0);

  const createEmpty = useCallback(
    () =>
      Array.from({ length: size }, () =>
        Array.from({ length: size }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
      ),
    [size]
  );

  const reset = useCallback(() => {
    setGrid(createEmpty());
    setStatus('READY');
    setSeconds(0);
  }, [createEmpty]);

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
    if (status !== 'PLAYING') return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  const populateMines = (base: MineCell[][], safeR: number, safeC: number) => {
    const next = base.map((row) => row.map((c) => ({ ...c })));
    let placed = 0;
    while (placed < mineCount) {
      const r = Math.floor(Math.random() * size);
      const c = Math.floor(Math.random() * size);
      if ((Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) || next[r][c].mine) continue;
      next[r][c].mine = true;
      placed++;
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && next[nr][nc].mine) count++;
          }
        }
        next[r][c].adj = count;
      }
    }
    return next;
  };

  const reveal = (r: number, c: number) => {
    if (status === 'WON' || status === 'LOST') return;
    let working = grid.map((row) => row.map((cell) => ({ ...cell })));
    if (status === 'READY') {
      working = populateMines(working, r, c);
      setStatus('PLAYING');
    }

    if (flagMode) {
      if (!working[r][c].revealed) {
        working[r][c].flagged = !working[r][c].flagged;
        playSound('click');
        setGrid(working);
      }
      return;
    }

    if (working[r][c].flagged || working[r][c].revealed) return;

    if (working[r][c].mine) {
      working.forEach((row) => row.forEach((cell) => cell.mine && (cell.revealed = true)));
      setGrid(working);
      setStatus('LOST');
      playSound('lose');
      return;
    }

    const queue: [number, number][] = [[r, c]];
    while (queue.length) {
      const [cr, cc] = queue.shift()!;
      if (working[cr][cc].revealed || working[cr][cc].flagged) continue;
      working[cr][cc].revealed = true;
      if (working[cr][cc].adj === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && !working[nr][nc].revealed) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    const unrevealedSafe = working.flat().filter((cell) => !cell.mine && !cell.revealed).length;
    setGrid(working);
    if (unrevealedSafe === 0) {
      setStatus('WON');
      playSound('win');
      onScore(Math.max(1, seconds), true);
    } else {
      playSound('move');
    }
  };

  const toggleFlagRight = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status !== 'PLAYING' && status !== 'READY') return;
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) =>
          ri === r && ci === c && !cell.revealed ? { ...cell, flagged: !cell.flagged } : cell
        )
      )
    );
    playSound('click');
  };

  const flagsUsed = grid.flat().filter((c) => c.flagged).length;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Mines Left: <strong className="font-mono tabular-nums">{mineCount - flagsUsed}</strong></span>
        <span>Time: <strong className="font-mono tabular-nums">{seconds}s</strong></span>
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
            flagMode ? 'bg-amber-500 border-amber-600 text-slate-950' : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>{flagMode ? 'Flag Mode On' : 'Reveal Mode'}</span>
        </button>
      </div>

      <div
        className="bg-slate-300 p-2 rounded-xl grid gap-1"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => reveal(r, c)}
              onContextMenu={(e) => toggleFlagRight(e, r, c)}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md text-xs sm:text-sm font-bold font-mono flex items-center justify-center cursor-pointer transition-colors ${
                cell.revealed
                  ? cell.mine
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-50 text-slate-900'
                  : cell.flagged
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-500 hover:bg-slate-400 text-white'
              }`}
            >
              {cell.revealed ? (cell.mine ? '*' : cell.adj || '') : cell.flagged ? 'F' : ''}
            </button>
          ))
        )}
      </div>

      {(status === 'WON' || status === 'LOST') && (
        <div className="flex items-center gap-4 bg-white border border-slate-200 rounded-xl px-5 py-3">
          <span className="text-sm font-semibold">
            {status === 'WON' ? `Cleared in ${seconds}s!` : 'Hit a hidden mine.'}
          </span>
          <button type="button" onClick={reset} className="px-4 py-1.5 bg-slate-900 text-white text-sm rounded-lg cursor-pointer">
            New Field
          </button>
        </div>
      )}
    </div>
  );
};

// 27-28: Sudoku 4x4 & 9x9 Generator
function generateSudoku(size: 4 | 9) {
  const box = size === 9 ? 3 : 2;
  const board = Array.from({ length: size }, () => Array(size).fill(0));
  const nums = Array.from({ length: size }, (_, i) => i + 1);

  const shuffle = <T,>(arr: T[]) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const isValid = (b: number[][], r: number, c: number, val: number) => {
    for (let i = 0; i < size; i++) {
      if (b[r][i] === val || b[i][c] === val) return false;
    }
    const sr = Math.floor(r / box) * box;
    const sc = Math.floor(c / box) * box;
    for (let dr = 0; dr < box; dr++) {
      for (let dc = 0; dc < box; dc++) {
        if (b[sr + dr][sc + dc] === val) return false;
      }
    }
    return true;
  };

  const solve = (pos = 0): boolean => {
    if (pos === size * size) return true;
    const r = Math.floor(pos / size);
    const c = pos % size;
    for (const n of shuffle(nums)) {
      if (isValid(board, r, c, n)) {
        board[r][c] = n;
        if (solve(pos + 1)) return true;
        board[r][c] = 0;
      }
    }
    return false;
  };
  solve();

  const solution = board.map((r) => [...r]);
  const puzzle = board.map((r) => [...r]);
  const blanks = size === 9 ? 42 : 7;
  let removed = 0;
  while (removed < blanks) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if (puzzle[r][c] !== 0) {
      puzzle[r][c] = 0;
      removed++;
    }
  }
  return { puzzle, solution };
}

export const SudokuGame: React.FC<GameProps> = ({ game, onScore }) => {
  const size: 4 | 9 = game.variant === '4x4' ? 4 : 9;
  const box = size === 9 ? 3 : 2;
  const [solution, setSolution] = useState<number[][]>([]);
  const [fixed, setFixed] = useState<boolean[][]>([]);
  const [grid, setGrid] = useState<number[][]>([]);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);

  const init = useCallback(() => {
    const { puzzle, solution: sol } = generateSudoku(size);
    setSolution(sol);
    setGrid(puzzle.map((r) => [...r]));
    setFixed(puzzle.map((r) => r.map((v) => v !== 0)));
    setSelected(null);
    setSeconds(0);
    setWon(false);
  }, [size]);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (won) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [won]);

  const placeNumber = useCallback(
    (n: number) => {
      if (!selected || won) return;
      const [r, c] = selected;
      if (fixed[r][c]) return;
      const next = grid.map((row) => [...row]);
      next[r][c] = n;
      setGrid(next);
      playSound('click');

      if (next.every((row, ri) => row.every((val, ci) => val === solution[ri][ci]))) {
        setWon(true);
        playSound('win');
        onScore(Math.max(1, seconds), true);
      }
    },
    [fixed, grid, onScore, seconds, selected, solution, won]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected) return;
      const num = Number(e.key);
      if (num >= 1 && num <= size) placeNumber(num);
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') placeNumber(0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placeNumber, selected, size]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Time: <strong className="font-mono tabular-nums">{seconds}s</strong></span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium cursor-pointer">
          New Puzzle
        </button>
      </div>

      <div
        className="grid bg-slate-900 p-1.5 rounded-xl gap-0.5"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((val, c) => {
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const wrong = val !== 0 && val !== solution[r][c];
            const rightBorder = (c + 1) % box === 0 && c + 1 < size ? 'mr-1' : '';
            const bottomBorder = (r + 1) % box === 0 && r + 1 < size ? 'mb-1' : '';
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => setSelected([r, c])}
                className={`${size === 9 ? 'w-9 h-9 sm:w-10 sm:h-10 text-base' : 'w-14 h-14 text-xl'} ${rightBorder} ${bottomBorder} font-mono font-semibold flex items-center justify-center cursor-pointer transition-colors ${
                  isSel
                    ? 'bg-amber-200 text-slate-950'
                    : fixed[r]?.[c]
                    ? 'bg-slate-100 text-slate-900'
                    : wrong
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-white text-emerald-700 hover:bg-slate-50'
                }`}
              >
                {val || ''}
              </button>
            );
          })
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: size }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => placeNumber(n)}
            className="w-10 h-10 bg-white border border-slate-200 hover:bg-slate-900 hover:text-white rounded-lg font-mono font-bold cursor-pointer transition-colors"
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          onClick={() => placeNumber(0)}
          className="px-3 h-10 bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium cursor-pointer hover:bg-slate-200"
        >
          Clear
        </button>
      </div>

      {won && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-medium">
          Puzzle solved cleanly in {seconds}s!
        </div>
      )}
    </div>
  );
};

// 29-30: Sliding 15 & 8 Puzzle
export const SlidingPuzzleGame: React.FC<GameProps> = ({ game, onScore }) => {
  const size = game.variant === '8' ? 3 : 4;
  const total = size * size;
  const [tiles, setTiles] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const init = useCallback(() => {
    const arr = Array.from({ length: total }, (_, i) => (i + 1) % total);
    let empty = total - 1;
    for (let step = 0; step < 180; step++) {
      const r = Math.floor(empty / size);
      const c = empty % size;
      const neighbors: number[] = [];
      if (r > 0) neighbors.push(empty - size);
      if (r < size - 1) neighbors.push(empty + size);
      if (c > 0) neighbors.push(empty - 1);
      if (c < size - 1) neighbors.push(empty + 1);
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      [arr[empty], arr[pick]] = [arr[pick], arr[empty]];
      empty = pick;
    }
    setTiles(arr);
    setMoves(0);
    setWon(false);
  }, [size, total]);

  useEffect(() => {
    init();
  }, [init]);

  const tap = (idx: number) => {
    if (won) return;
    const empty = tiles.indexOf(0);
    const r1 = Math.floor(idx / size);
    const c1 = idx % size;
    const r2 = Math.floor(empty / size);
    const c2 = empty % size;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    const next = [...tiles];
    [next[idx], next[empty]] = [next[empty], next[idx]];
    const nextMoves = moves + 1;
    setTiles(next);
    setMoves(nextMoves);
    playSound('move');

    if (next.every((v, i) => v === (i + 1) % total)) {
      setWon(true);
      playSound('win');
      onScore(nextMoves, true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-sm">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Moves: <strong className="font-mono tabular-nums">{moves}</strong></span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium cursor-pointer">Shuffle</button>
      </div>

      <div
        className="w-full bg-amber-950/90 p-3 rounded-2xl grid gap-2"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {tiles.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            disabled={v === 0}
            className={`aspect-square rounded-xl font-display font-bold text-2xl transition-transform cursor-pointer ${
              v === 0
                ? 'bg-amber-950/40 cursor-default'
                : 'bg-amber-100 hover:bg-amber-50 text-amber-950 shadow-sm active:scale-95'
            }`}
          >
            {v || ''}
          </button>
        ))}
      </div>

      {won && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-medium">
          Tray restored in {moves} moves!
        </div>
      )}
    </div>
  );
};

// 31-32: Lights Out 5x5 & 4x4
export const LightsOutGame: React.FC<GameProps> = ({ game, onScore }) => {
  const size = game.variant === '4x4' ? 4 : 5;
  const [board, setBoard] = useState<boolean[][]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const toggleCross = (grid: boolean[][], r: number, c: number) => {
    const next = grid.map((row) => [...row]);
    const dirs = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        next[nr][nc] = !next[nr][nc];
      }
    }
    return next;
  };

  const init = useCallback(() => {
    let g = Array.from({ length: size }, () => Array(size).fill(false));
    for (let i = 0; i < size * 3; i++) {
      g = toggleCross(g, Math.floor(Math.random() * size), Math.floor(Math.random() * size));
    }
    if (g.flat().every((v) => !v)) g = toggleCross(g, 1, 1);
    setBoard(g);
    setMoves(0);
    setWon(false);
  }, [size]);

  useEffect(() => {
    init();
  }, [init]);

  const clickLamp = (r: number, c: number) => {
    if (won) return;
    const next = toggleCross(board, r, c);
    const nextMoves = moves + 1;
    setBoard(next);
    setMoves(nextMoves);
    playSound('click');
    if (next.flat().every((v) => !v)) {
      setWon(true);
      playSound('win');
      onScore(nextMoves, true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-sm">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Moves: <strong className="font-mono tabular-nums">{moves}</strong></span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium cursor-pointer">New Pattern</button>
      </div>
      <div
        className="w-full bg-slate-900 p-3 rounded-2xl grid gap-2"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((lit, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => clickLamp(r, c)}
              className={`aspect-square rounded-xl border transition-colors cursor-pointer ${
                lit
                  ? 'bg-amber-400 border-amber-300'
                  : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
              }`}
            />
          ))
        )}
      </div>
      {won && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-medium">
          All lamps extinguished in {moves} moves!
        </div>
      )}
    </div>
  );
};

// 33-34: Nonogram / Picross 5x5 & 7x7
function getClues(line: boolean[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v) run++;
    else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length ? clues : [0];
}

export const NonogramGame: React.FC<GameProps> = ({ game, onScore }) => {
  const size = game.variant === '7x7' ? 7 : 5;
  const [solution, setSolution] = useState<boolean[][]>([]);
  const [marks, setMarks] = useState<(0 | 1 | 2)[][]>([]); // 0=blank, 1=fill, 2=X
  const [mode, setMode] = useState<1 | 2>(1);
  const [solvedCount, setSolvedCount] = useState(0);
  const [won, setWon] = useState(false);

  const init = useCallback(() => {
    const sol = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => Math.random() < 0.56)
    );
    sol[0][0] = true;
    setSolution(sol);
    setMarks(Array.from({ length: size }, () => Array(size).fill(0)));
    setWon(false);
  }, [size]);

  useEffect(() => {
    init();
  }, [init]);

  const rowClues = useMemo(() => solution.map((r) => getClues(r)), [solution]);
  const colClues = useMemo(
    () =>
      solution.length
        ? solution[0].map((_, c) => getClues(solution.map((r) => r[c])))
        : [],
    [solution]
  );

  const toggle = (r: number, c: number) => {
    if (won) return;
    const next = marks.map((row) => [...row]);
    next[r][c] = next[r][c] === mode ? 0 : mode;
    setMarks(next);
    playSound('click');

    const ok = solution.every((row, ri) =>
      row.every((filled, ci) => (next[ri][ci] === 1) === filled)
    );
    if (ok) {
      setWon(true);
      const nextCount = solvedCount + 1;
      setSolvedCount(nextCount);
      playSound('win');
      onScore(nextCount);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Solved: <strong className="font-mono tabular-nums">{solvedCount}</strong></span>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setMode(1)}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${mode === 1 ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
          >
            Fill
          </button>
          <button
            type="button"
            onClick={() => setMode(2)}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${mode === 2 ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
          >
            Mark X
          </button>
        </div>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium cursor-pointer">
          New Grid
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 overflow-x-auto">
        <div className="inline-grid gap-1" style={{ gridTemplateColumns: `auto repeat(${size}, 2.25rem)` }}>
          <div />
          {colClues.map((cl, i) => (
            <div key={i} className="flex flex-col items-center justify-end pb-1 text-xs font-mono text-slate-600 leading-tight">
              {cl.map((n, j) => (
                <span key={j}>{n}</span>
              ))}
            </div>
          ))}
          {marks.map((row, r) => (
            <React.Fragment key={r}>
              <div className="flex items-center justify-end gap-1 pr-2 text-xs font-mono text-slate-600">
                {rowClues[r]?.map((n, j) => (
                  <span key={j}>{n}</span>
                ))}
              </div>
              {row.map((val, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => toggle(r, c)}
                  className={`w-9 h-9 rounded-md border text-sm font-bold cursor-pointer ${
                    val === 1
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : val === 2
                      ? 'bg-slate-100 border-slate-300 text-slate-400'
                      : 'bg-white border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {val === 2 ? '×' : ''}
                </button>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>

      {won && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-medium">
          <span>Picture solved!</span>
          <button type="button" onClick={init} className="px-3 py-1 bg-emerald-700 text-white rounded-lg text-xs cursor-pointer">
            Next Puzzle
          </button>
        </div>
      )}
    </div>
  );
};

// 35-36: Tower of Hanoi (4 & 6 disks)
export const HanoiGame: React.FC<GameProps> = ({ game, onScore }) => {
  const disks = game.variant === '6' ? 6 : 4;
  const optimal = Math.pow(2, disks) - 1;
  const [pegs, setPegs] = useState<number[][]>([[], [], []]);
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const init = useCallback(() => {
    setPegs([Array.from({ length: disks }, (_, i) => disks - i), [], []]);
    setSelectedPeg(null);
    setMoves(0);
    setWon(false);
  }, [disks]);

  useEffect(() => {
    init();
  }, [init]);

  const clickPeg = (idx: number) => {
    if (won) return;
    if (selectedPeg === null) {
      if (pegs[idx].length === 0) return;
      setSelectedPeg(idx);
      playSound('click');
      return;
    }
    if (selectedPeg === idx) {
      setSelectedPeg(null);
      return;
    }
    const disk = pegs[selectedPeg][pegs[selectedPeg].length - 1];
    const targetTop = pegs[idx][pegs[idx].length - 1];
    if (targetTop !== undefined && targetTop < disk) {
      playSound('hit');
      setSelectedPeg(null);
      return;
    }
    const next = pegs.map((p) => [...p]);
    next[selectedPeg].pop();
    next[idx].push(disk);
    const nextMoves = moves + 1;
    setPegs(next);
    setSelectedPeg(null);
    setMoves(nextMoves);
    playSound('move');

    if (next[2].length === disks) {
      setWon(true);
      playSound('win');
      onScore(nextMoves, true);
    }
  };

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Moves: <strong className="font-mono tabular-nums">{moves}</strong> / Optimal {optimal}</span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium cursor-pointer">Reset</button>
      </div>

      <div className="w-full grid grid-cols-3 gap-4 bg-white border border-slate-200 rounded-2xl p-6">
        {pegs.map((stack, i) => (
          <button
            key={i}
            type="button"
            onClick={() => clickPeg(i)}
            className={`h-52 rounded-xl border p-3 flex flex-col-reverse items-center gap-1.5 relative cursor-pointer transition-colors ${
              selectedPeg === i ? 'border-amber-500 bg-amber-50/50' : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="w-full h-2 bg-slate-800 rounded" />
            {stack.map((d) => (
              <div
                key={d}
                className="h-5 rounded bg-slate-900 text-white text-[11px] font-mono flex items-center justify-center"
                style={{ width: `${30 + (d / disks) * 65}%` }}
              >
                {d}
              </div>
            ))}
          </button>
        ))}
      </div>

      {won && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-medium">
          Tower transferred in {moves} moves!
        </div>
      )}
    </div>
  );
};

// 37-38: Sokoban Crate Pusher & Vaults
const SOKOBAN_CRATES = [
  ['######', '#.o@.#', '#.$..#', '#....#', '######'],
  ['#######', '#..o..#', '#.$$@.#', '#..o..#', '#######'],
  ['#######', '#.o...#', '#.$$..#', '#.o.@.#', '#######'],
  ['########', '#..o...#', '#.$$$..#', '#.o.o@.#', '########'],
];

const SOKOBAN_VAULTS = [
  ['#######', '#oo...#', '#.$$@.#', '#.....#', '#######'],
  ['########', '#.o..o.#', '#..$$..#', '#..$@..#', '#..o...#', '########'],
  ['########', '#o.o...#', '#.$$$..#', '#..o.@.#', '########'],
  ['########', '#oo....#', '#.$$$..#', '#.o..@.#', '########'],
];

export const SokobanGame: React.FC<GameProps> = ({ game, onScore }) => {
  const maps = game.variant === 'vaults' ? SOKOBAN_VAULTS : SOKOBAN_CRATES;
  const [level, setLevel] = useState(0);
  const [player, setPlayer] = useState({ x: 1, y: 1 });
  const [boxes, setBoxes] = useState<{ x: number; y: number }[]>([]);
  const [history, setHistory] = useState<{ player: { x: number; y: number }; boxes: { x: number; y: number }[] }[]>([]);
  const [cleared, setCleared] = useState(0);

  const loadLevel = useCallback(
    (idx: number) => {
      const m = maps[idx];
      let px = 1;
      let py = 1;
      const b: { x: number; y: number }[] = [];
      m.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch === '@') {
            px = x;
            py = y;
          }
          if (ch === '$') b.push({ x, y });
        });
      });
      setPlayer({ x: px, y: py });
      setBoxes(b);
      setHistory([]);
    },
    [maps]
  );

  useEffect(() => {
    loadLevel(level);
  }, [level, loadLevel]);

  const currentMap = maps[level];
  const goals = useMemo(() => {
    const g: { x: number; y: number }[] = [];
    currentMap.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === 'o') g.push({ x, y });
      });
    });
    return g;
  }, [currentMap]);

  const move = useCallback(
    (dx: number, dy: number) => {
      const nx = player.x + dx;
      const ny = player.y + dy;
      if (currentMap[ny]?.[nx] === '#') return;

      const boxIdx = boxes.findIndex((b) => b.x === nx && b.y === ny);
      const nextBoxes = boxes.map((b) => ({ ...b }));
      if (boxIdx >= 0) {
        const bx = nx + dx;
        const by = ny + dy;
        if (currentMap[by]?.[bx] === '#' || boxes.some((b) => b.x === bx && b.y === by)) return;
        nextBoxes[boxIdx] = { x: bx, y: by };
      }

      setHistory((h) => [...h, { player, boxes }]);
      setPlayer({ x: nx, y: ny });
      setBoxes(nextBoxes);
      playSound('move');

      if (goals.every((g) => nextBoxes.some((b) => b.x === g.x && b.y === g.y))) {
        const nextCleared = Math.max(cleared, level + 1);
        setCleared(nextCleared);
        onScore(nextCleared);
        playSound('win');
        setTimeout(() => {
          setLevel((l) => (l + 1) % maps.length);
        }, 550);
      }
    },
    [boxes, cleared, currentMap, goals, level, maps.length, onScore, player]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        move(0, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        move(0, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        move(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        move(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setPlayer(prev.player);
    setBoxes(prev.boxes);
    setHistory((h) => h.slice(0, -1));
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Level: <strong className="font-mono tabular-nums">{level + 1} / {maps.length}</strong></span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={undo} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button type="button" onClick={() => loadLevel(level)} className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">
            Reset
          </button>
        </div>
      </div>

      <div className="bg-slate-900 p-4 rounded-2xl flex flex-col gap-1">
        {currentMap.map((row, y) => (
          <div key={y} className="flex gap-1">
            {[...row].map((ch, x) => {
              const isP = player.x === x && player.y === y;
              const isB = boxes.some((b) => b.x === x && b.y === y);
              const isG = ch === 'o';
              return (
                <div
                  key={x}
                  className={`w-10 h-10 rounded-md flex items-center justify-center font-bold text-sm ${
                    ch === '#'
                      ? 'bg-slate-700'
                      : isP
                      ? 'bg-sky-400 text-slate-950'
                      : isB && isG
                      ? 'bg-emerald-500 text-white'
                      : isB
                      ? 'bg-amber-500 text-slate-950'
                      : isG
                      ? 'bg-slate-800 border-2 border-emerald-400 text-emerald-400'
                      : 'bg-slate-800'
                  }`}
                >
                  {isP ? 'P' : isB ? 'B' : isG ? '·' : ''}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button type="button" onClick={() => move(0, -1)} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowUp className="w-4 h-4" /></button>
        <div />
        <button type="button" onClick={() => move(-1, 0)} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
        <button type="button" onClick={() => move(0, 1)} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowDown className="w-4 h-4" /></button>
        <button type="button" onClick={() => move(1, 0)} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
};

// 39: Aqueduct Pipes
type PipeKind = 'straight' | 'corner' | 'tee';
interface PipeTile {
  kind: PipeKind;
  rot: number; // 0..3 * 90deg
}

const BASE_PORTS: Record<PipeKind, [boolean, boolean, boolean, boolean]> = {
  // [top, right, bottom, left]
  straight: [false, true, false, true],
  corner: [false, true, true, false],
  tee: [false, true, true, true],
};

function getPorts(tile: PipeTile): [boolean, boolean, boolean, boolean] {
  const b = BASE_PORTS[tile.kind];
  const r = tile.rot % 4;
  return [b[(4 - r) % 4], b[(5 - r) % 4], b[(6 - r) % 4], b[(7 - r) % 4]];
}

export const PipeConnectGame: React.FC<GameProps> = ({ onScore }) => {
  const SIZE = 5;
  const [tiles, setTiles] = useState<PipeTile[][]>([]);
  const [solvedCount, setSolvedCount] = useState(0);

  const buildBoard = useCallback(() => {
    const kinds: PipeKind[] = ['straight', 'corner', 'tee'];
    const grid: PipeTile[][] = Array.from({ length: SIZE }, (_, r) =>
      Array.from({ length: SIZE }, (_, c) => {
        if ((r === 0 && c === 0) || (r === SIZE - 1 && c === SIZE - 1)) {
          return { kind: 'tee', rot: Math.floor(Math.random() * 4) };
        }
        return {
          kind: r === c ? 'corner' : kinds[(r * 3 + c + Math.floor(Math.random() * 2)) % kinds.length],
          rot: Math.floor(Math.random() * 4),
        };
      })
    );
    // Guarantee a solvable path along top-left staircase by setting specific kinds
    for (let i = 0; i < SIZE; i++) {
      grid[i][i] = { kind: i === 0 || i === SIZE - 1 ? 'tee' : 'corner', rot: Math.floor(Math.random() * 4) };
      if (i + 1 < SIZE) grid[i][i + 1] = { kind: 'corner', rot: Math.floor(Math.random() * 4) };
    }
    setTiles(grid);
  }, []);

  useEffect(() => {
    buildBoard();
  }, [buildBoard]);

  const wet = useMemo(() => {
    if (!tiles.length) return new Set<string>();
    const visited = new Set<string>();
    const startPorts = getPorts(tiles[0][0]);
    if (!startPorts[3] && !startPorts[2] && !startPorts[1]) return visited;
    const queue: [number, number][] = [[0, 0]];
    visited.add('0,0');
    const dirs: [number, number, number, number][] = [
      [-1, 0, 0, 2],
      [0, 1, 1, 3],
      [1, 0, 2, 0],
      [0, -1, 3, 1],
    ];
    while (queue.length) {
      const [r, c] = queue.shift()!;
      const p = getPorts(tiles[r][c]);
      for (const [dr, dc, outIdx, inIdx] of dirs) {
        if (!p[outIdx]) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue;
        const np = getPorts(tiles[nr][nc]);
        if (np[inIdx] && !visited.has(`${nr},${nc}`)) {
          visited.add(`${nr},${nc}`);
          queue.push([nr, nc]);
        }
      }
    }
    return visited;
  }, [tiles]);

  const won = wet.has(`${SIZE - 1},${SIZE - 1}`) && getPorts(tiles[SIZE - 1]?.[SIZE - 1] ?? { kind: 'tee', rot: 0 })[1];

  const rotate = (r: number, c: number) => {
    if (won) return;
    const next = tiles.map((row, ri) =>
      row.map((t, ci) => (ri === r && ci === c ? { ...t, rot: (t.rot + 1) % 4 } : t))
    );
    setTiles(next);
    playSound('click');
  };

  useEffect(() => {
    if (won) {
      const next = solvedCount + 1;
      setSolvedCount(next);
      onScore(next);
      playSound('win');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Solved: <strong className="font-mono tabular-nums">{solvedCount}</strong></span>
        <span className="text-xs text-slate-500">Top-Left In → Bottom-Right Out</span>
        <button type="button" onClick={buildBoard} className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium cursor-pointer">
          New Pipes
        </button>
      </div>

      <div className="bg-slate-900 p-4 rounded-2xl grid grid-cols-5 gap-1.5">
        {tiles.map((row, r) =>
          row.map((t, c) => {
            const ports = getPorts(t);
            const isWet = wet.has(`${r},${c}`);
            const stroke = isWet ? '#38BDF8' : '#94A3B8';
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => rotate(r, c)}
                className={`w-14 h-14 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer relative ${
                  r === 0 && c === 0 ? 'ring-2 ring-sky-400' : r === SIZE - 1 && c === SIZE - 1 ? 'ring-2 ring-emerald-400' : ''
                }`}
              >
                <svg viewBox="0 0 40 40" className="w-12 h-12">
                  <circle cx="20" cy="20" r="5" fill={stroke} />
                  {ports[0] && <line x1="20" y1="20" x2="20" y2="0" stroke={stroke} strokeWidth="7" />}
                  {ports[1] && <line x1="20" y1="20" x2="40" y2="20" stroke={stroke} strokeWidth="7" />}
                  {ports[2] && <line x1="20" y1="20" x2="20" y2="40" stroke={stroke} strokeWidth="7" />}
                  {ports[3] && <line x1="20" y1="20" x2="0" y2="20" stroke={stroke} strokeWidth="7" />}
                </svg>
              </button>
            );
          })
        )}
      </div>

      {won && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-sm font-medium">
          <span>Water reached the drain!</span>
          <button type="button" onClick={buildBoard} className="px-3 py-1 bg-emerald-700 text-white rounded-lg text-xs cursor-pointer">
            Next Grid
          </button>
        </div>
      )}
    </div>
  );
};

// 40: Chroma Flood (Flood Fill)
const FLOOD_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899'];

export const FloodFillGame: React.FC<GameProps> = ({ onScore }) => {
  const SIZE = 12;
  const MAX_MOVES = 22;
  const [board, setBoard] = useState<number[][]>([]);
  const [moves, setMoves] = useState(0);
  const [wins, setWins] = useState(0);

  const init = useCallback(() => {
    setBoard(
      Array.from({ length: SIZE }, () =>
        Array.from({ length: SIZE }, () => Math.floor(Math.random() * FLOOD_COLORS.length))
      )
    );
    setMoves(0);
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  const won = board.length > 0 && board.flat().every((c) => c === board[0][0]);
  const lost = !won && moves >= MAX_MOVES;

  const pickColor = (target: number) => {
    if (won || lost) return;
    const orig = board[0][0];
    if (orig === target) return;

    const next = board.map((r) => [...r]);
    const queue: [number, number][] = [[0, 0]];
    const seen = new Set<string>(['0,0']);
    while (queue.length) {
      const [r, c] = queue.shift()!;
      next[r][c] = target;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !seen.has(`${nr},${nc}`) && next[nr][nc] === orig) {
          seen.add(`${nr},${nc}`);
          queue.push([nr, nc]);
        }
      }
    }
    setBoard(next);
    setMoves((m) => m + 1);
    playSound('move');

    if (next.flat().every((c) => c === target)) {
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Moves: <strong className="font-mono tabular-nums">{moves} / {MAX_MOVES}</strong></span>
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Board</button>
      </div>

      <div className="bg-white border border-slate-200 p-2 rounded-xl grid grid-cols-12 gap-0.5">
        {board.flat().map((colorIdx, i) => (
          <div key={i} className="w-6 h-6 sm:w-7 sm:h-7 rounded-[3px]" style={{ backgroundColor: FLOOD_COLORS[colorIdx] }} />
        ))}
      </div>

      <div className="flex items-center gap-2.5">
        {FLOOD_COLORS.map((hex, idx) => (
          <button
            key={hex}
            type="button"
            onClick={() => pickColor(idx)}
            aria-label={`Flood color ${idx + 1}`}
            className="w-10 h-10 rounded-full border-2 border-white shadow-sm hover:scale-105 transition-transform cursor-pointer"
            style={{ backgroundColor: hex }}
          />
        ))}
      </div>

      {(won || lost) && (
        <div className="flex items-center gap-3 bg-white border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium">
          <span>{won ? `Board unified in ${moves} moves!` : 'Out of moves!'}</span>
          <button type="button" onClick={init} className="px-3 py-1 bg-slate-900 text-white rounded-lg text-xs cursor-pointer">Play Again</button>
        </div>
      )}
    </div>
  );
};

// 41: Cluster Burst (SameGame)
export const SameGameBurst: React.FC<GameProps> = ({ onScore }) => {
  const ROWS = 10;
  const COLS = 10;
  const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6'];
  const [board, setBoard] = useState<(number | null)[][]>([]);
  const [score, setScore] = useState(0);

  const init = useCallback(() => {
    setBoard(
      Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => Math.floor(Math.random() * COLORS.length))
      )
    );
    setScore(0);
  }, []);

  useEffect(() => {
    init();
  }, [init]);

  const getGroup = (r: number, c: number) => {
    const color = board[r]?.[c];
    if (color === null || color === undefined) return [];
    const seen = new Set<string>([`${r},${c}`]);
    const queue: [number, number][] = [[r, c]];
    const group: [number, number][] = [];
    while (queue.length) {
      const [cr, cc] = queue.shift()!;
      group.push([cr, cc]);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = cr + dr;
        const nc = cc + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !seen.has(`${nr},${nc}`) && board[nr][nc] === color) {
          seen.add(`${nr},${nc}`);
          queue.push([nr, nc]);
        }
      }
    }
    return group;
  };

  const pop = (r: number, c: number) => {
    const group = getGroup(r, c);
    if (group.length < 2) return;
    const next = board.map((row) => [...row]);
    for (const [gr, gc] of group) next[gr][gc] = null;

    // Gravity down + compact left
    const cols: (number | null)[][] = [];
    for (let col = 0; col < COLS; col++) {
      const items = next.map((row) => row[col]).filter((v) => v !== null);
      if (items.length > 0) {
        const padded: (number | null)[] = Array(ROWS - items.length).fill(null).concat(items);
        cols.push(padded);
      }
    }
    while (cols.length < COLS) cols.push(Array(ROWS).fill(null));
    const collapsed = Array.from({ length: ROWS }, (_, rowIdx) => cols.map((col) => col[rowIdx]));

    const gained = group.length * (group.length - 1) * 5;
    const nextScore = score + gained;
    setBoard(collapsed);
    setScore(nextScore);
    onScore(nextScore);
    playSound('score');
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Score: <strong className="font-mono tabular-nums">{score}</strong></span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Grid</button>
      </div>
      <div className="bg-slate-900 p-3 rounded-2xl grid grid-cols-10 gap-1">
        {board.map((row, r) =>
          row.map((val, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => pop(r, c)}
              disabled={val === null}
              className="w-8 h-8 rounded-md transition-transform hover:scale-95 cursor-pointer disabled:opacity-0 disabled:cursor-default"
              style={{ backgroundColor: val !== null ? COLORS[val] : 'transparent' }}
            />
          ))
        )}
      </div>
    </div>
  );
};

// 42: Cross Peg Solitaire
export const PegSolitaireGame: React.FC<GameProps> = ({ onScore }) => {
  // -1 invalid, 0 empty, 1 peg
  const makeBoard = () =>
    Array.from({ length: 7 }, (_, r) =>
      Array.from({ length: 7 }, (_, c) => {
        if ((r < 2 || r > 4) && (c < 2 || c > 4)) return -1;
        if (r === 3 && c === 3) return 0;
        return 1;
      })
    );

  const [board, setBoard] = useState<number[][]>(makeBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);

  const pegsLeft = board.flat().filter((v) => v === 1).length;

  const reset = () => {
    setBoard(makeBoard());
    setSelected(null);
  };

  const tap = (r: number, c: number) => {
    const val = board[r][c];
    if (val === -1) return;
    if (val === 1) {
      setSelected([r, c]);
      playSound('click');
      return;
    }
    if (val === 0 && selected) {
      const [sr, sc] = selected;
      const dr = r - sr;
      const dc = c - sc;
      if ((Math.abs(dr) === 2 && dc === 0) || (Math.abs(dc) === 2 && dr === 0)) {
        const mr = sr + dr / 2;
        const mc = sc + dc / 2;
        if (board[mr][mc] === 1) {
          const next = board.map((row) => [...row]);
          next[sr][sc] = 0;
          next[mr][mc] = 0;
          next[r][c] = 1;
          setBoard(next);
          setSelected(null);
          const remaining = next.flat().filter((v) => v === 1).length;
          onScore(remaining, true);
          playSound(remaining === 1 ? 'win' : 'move');
        }
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-sm">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Pegs Remaining: <strong className="font-mono tabular-nums">{pegsLeft}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>
      <div className="bg-amber-950 p-4 rounded-2xl grid grid-cols-7 gap-2">
        {board.map((row, r) =>
          row.map((v, c) =>
            v === -1 ? (
              <div key={`${r}-${c}`} className="w-9 h-9" />
            ) : (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => tap(r, c)}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all ${
                  v === 1
                    ? selected?.[0] === r && selected?.[1] === c
                      ? 'bg-amber-300 ring-2 ring-white scale-105'
                      : 'bg-amber-100 hover:bg-amber-200'
                    : 'bg-amber-900/70 border border-amber-800'
                }`}
              />
            )
          )
        )}
      </div>
    </div>
  );
};
