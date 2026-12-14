import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameProps } from './types';
import { playSound } from '../utils/sound';

// 43-44: Tic-Tac-Toe & Misère Tic-Tac-Toe
export const TicTacToeGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isMisere = game.variant === 'misere';
  const [board, setBoard] = useState<(null | 'X' | 'O')[]>(Array(9).fill(null));
  const [wins, setWins] = useState(0);
  const [status, setStatus] = useState('Your turn (X)');
  const [over, setOver] = useState(false);

  const checkWinner = (b: (null | 'X' | 'O')[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    for (const [a, c, d] of lines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return null;
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setStatus('Your turn (X)');
    setOver(false);
  };

  const minimax = (b: (null | 'X' | 'O')[], isMax: boolean): number => {
    const w = checkWinner(b);
    if (w) {
      if (isMisere) return w === 'O' ? -10 : 10;
      return w === 'O' ? 10 : -10;
    }
    if (b.every(Boolean)) return 0;

    let best = isMax ? -99 : 99;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = isMax ? 'O' : 'X';
        const val = minimax(b, !isMax);
        b[i] = null;
        best = isMax ? Math.max(best, val) : Math.min(best, val);
      }
    }
    return best;
  };

  const playCell = (idx: number) => {
    if (over || board[idx]) return;
    const next = [...board];
    next[idx] = 'X';
    playSound('click');

    const w1 = checkWinner(next);
    if (w1) {
      const playerWon = isMisere ? w1 === 'O' : w1 === 'X';
      setBoard(next);
      setOver(true);
      if (playerWon) {
        const nw = wins + 1;
        setWins(nw);
        onScore(nw);
        setStatus('You win!');
        playSound('win');
      } else {
        setStatus(isMisere ? 'You completed 3-in-a-row (Bot wins)!' : 'Bot wins!');
        playSound('lose');
      }
      return;
    }
    if (next.every(Boolean)) {
      setBoard(next);
      setOver(true);
      setStatus('Draw!');
      return;
    }

    setBoard(next);
    setStatus('Bot thinking...');
    setTimeout(() => {
      let bestMove = -1;
      let bestScore = -999;
      for (let i = 0; i < 9; i++) {
        if (!next[i]) {
          next[i] = 'O';
          const sc = minimax(next, false);
          next[i] = null;
          if (sc > bestScore) {
            bestScore = sc;
            bestMove = i;
          }
        }
      }
      if (bestMove >= 0) next[bestMove] = 'O';
      setBoard([...next]);
      const w2 = checkWinner(next);
      if (w2) {
        const playerWon = isMisere ? w2 === 'O' : w2 === 'X';
        setOver(true);
        if (playerWon) {
          const nw = wins + 1;
          setWins(nw);
          onScore(nw);
          setStatus(isMisere ? 'Bot forced into 3-in-a-row — You win!' : 'You win!');
          playSound('win');
        } else {
          setStatus('Bot wins!');
          playSound('lose');
        }
      } else if (next.every(Boolean)) {
        setOver(true);
        setStatus('Draw!');
      } else {
        setStatus('Your turn (X)');
        playSound('move');
      }
    }, 320);
  };

  return (
    <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span className="font-medium text-slate-700">{status}</span>
      </div>
      <div className="grid grid-cols-3 gap-2.5 w-full">
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => playCell(i)}
            className={`aspect-square rounded-xl border text-3xl font-display font-bold cursor-pointer transition-colors ${
              v === 'X'
                ? 'bg-slate-900 border-slate-900 text-white'
                : v === 'O'
                ? 'bg-amber-100 border-amber-300 text-amber-950'
                : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {v ?? ''}
          </button>
        ))}
      </div>
      <button type="button" onClick={reset} className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium cursor-pointer">
        New Round
      </button>
    </div>
  );
};

// 45-46: Connect Four (7x6) & Gomoku 5-in-a-Row (11x11)
export const ConnectGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isFive = game.variant === 'five';
  const ROWS = isFive ? 11 : 6;
  const COLS = isFive ? 11 : 7;
  const TARGET = isFive ? 5 : 4;

  const [board, setBoard] = useState<number[][]>(() =>
    Array.from({ length: ROWS }, () => Array(COLS).fill(0))
  );
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<number>(0);
  const [wins, setWins] = useState(0);

  const reset = useCallback(() => {
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
    setTurn(1);
    setWinner(0);
  }, [COLS, ROWS]);

  const checkWin = (b: number[][], player: number) => {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (b[r][c] !== player) continue;
        for (const [dr, dc] of dirs) {
          let ok = true;
          for (let k = 1; k < TARGET; k++) {
            const nr = r + dr * k;
            const nc = c + dc * k;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || b[nr][nc] !== player) {
              ok = false;
              break;
            }
          }
          if (ok) return true;
        }
      }
    }
    return false;
  };

  const dropRow = (b: number[][], col: number) => {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (b[r][col] === 0) return r;
    }
    return -1;
  };

  const botPick = (b: number[][]): [number, number] | null => {
    const candidates: [number, number][] = [];
    if (!isFive) {
      for (let c = 0; c < COLS; c++) {
        const r = dropRow(b, c);
        if (r >= 0) candidates.push([r, c]);
      }
    } else {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (b[r][c] === 0) candidates.push([r, c]);
        }
      }
    }
    if (!candidates.length) return null;

    // 1) Win immediately
    for (const [r, c] of candidates) {
      b[r][c] = 2;
      if (checkWin(b, 2)) {
        b[r][c] = 0;
        return [r, c];
      }
      b[r][c] = 0;
    }
    // 2) Block human win
    for (const [r, c] of candidates) {
      b[r][c] = 1;
      if (checkWin(b, 1)) {
        b[r][c] = 0;
        return [r, c];
      }
      b[r][c] = 0;
    }
    // 3) Prefer center / adjacent to existing
    candidates.sort((a, z) => {
      const da = Math.abs(a[0] - ROWS / 2) + Math.abs(a[1] - COLS / 2);
      const dz = Math.abs(z[0] - ROWS / 2) + Math.abs(z[1] - COLS / 2);
      return da - dz;
    });
    return candidates[Math.floor(Math.random() * Math.min(3, candidates.length))];
  };

  const handleMove = (r: number, c: number) => {
    if (winner || turn !== 1) return;
    const targetRow = isFive ? r : dropRow(board, c);
    if (targetRow < 0 || board[targetRow][c] !== 0) return;

    const next = board.map((row) => [...row]);
    next[targetRow][c] = 1;
    setBoard(next);
    playSound('click');

    if (checkWin(next, 1)) {
      setWinner(1);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
      return;
    }

    setTurn(2);
    setTimeout(() => {
      const move = botPick(next);
      if (move) {
        next[move[0]][move[1]] = 2;
        setBoard([...next]);
        if (checkWin(next, 2)) {
          setWinner(2);
          playSound('lose');
          return;
        }
        playSound('move');
      }
      setTurn(1);
    }, 360);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span className="font-medium">
          {winner === 1 ? 'You Win!' : winner === 2 ? 'Bot Wins!' : turn === 1 ? 'Your Move' : 'Bot Thinking...'}
        </span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>

      <div
        className={`p-3 rounded-2xl grid gap-1.5 ${isFive ? 'bg-amber-100 border border-amber-300' : 'bg-blue-700'}`}
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => handleMove(r, c)}
              className={`${isFive ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-10 h-10 sm:w-12 sm:h-12'} rounded-full cursor-pointer transition-colors border ${
                cell === 1
                  ? isFive
                    ? 'bg-slate-900 border-slate-950'
                    : 'bg-rose-500 border-rose-600'
                  : cell === 2
                  ? isFive
                    ? 'bg-white border-slate-400'
                    : 'bg-amber-400 border-amber-500'
                  : isFive
                  ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-200/70'
                  : 'bg-slate-950/35 border-blue-800 hover:bg-slate-950/55'
              }`}
            />
          ))
        )}
      </div>
    </div>
  );
};

// 47: Reversi / Othello
export const ReversiGame: React.FC<GameProps> = ({ onScore }) => {
  const initBoard = () => {
    const b = Array.from({ length: 8 }, () => Array(8).fill(0));
    b[3][3] = 2;
    b[3][4] = 1;
    b[4][3] = 1;
    b[4][4] = 2;
    return b;
  };

  const [board, setBoard] = useState<number[][]>(initBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [over, setOver] = useState(false);

  const getFlips = (b: number[][], r: number, c: number, player: number) => {
    if (b[r][c] !== 0) return [];
    const opp = player === 1 ? 2 : 1;
    const flips: [number, number][] = [];
    for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
      const line: [number, number][] = [];
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === opp) {
        line.push([nr, nc]);
        nr += dr;
        nc += dc;
      }
      if (line.length > 0 && nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] === player) {
        flips.push(...line);
      }
    }
    return flips;
  };

  const validMoves = (b: number[][], player: number) => {
    const list: { r: number; c: number; flips: [number, number][] }[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const flips = getFlips(b, r, c, player);
        if (flips.length > 0) list.push({ r, c, flips });
      }
    }
    return list;
  };

  const applyMove = (b: number[][], r: number, c: number, player: number, flips: [number, number][]) => {
    const next = b.map((row) => [...row]);
    next[r][c] = player;
    flips.forEach(([fr, fc]) => (next[fr][fc] = player));
    return next;
  };

  const myMoves = useMemo(() => (turn === 1 ? validMoves(board, 1) : []), [board, turn]);

  const counts = useMemo(() => {
    const flat = board.flat();
    return {
      p1: flat.filter((v) => v === 1).length,
      p2: flat.filter((v) => v === 2).length,
    };
  }, [board]);

  const finishIfDone = (b: number[][]) => {
    if (validMoves(b, 1).length === 0 && validMoves(b, 2).length === 0) {
      setOver(true);
      const p1 = b.flat().filter((v) => v === 1).length;
      const p2 = b.flat().filter((v) => v === 2).length;
      if (p1 > p2) {
        onScore(p1);
        playSound('win');
      } else {
        playSound('lose');
      }
      return true;
    }
    return false;
  };

  const runBot = (b: number[][]) => {
    setTimeout(() => {
      const moves = validMoves(b, 2);
      if (moves.length === 0) {
        if (!finishIfDone(b)) setTurn(1);
        return;
      }
      // Corner preference + flip count
      moves.sort((a, z) => {
        const ac = (a.r === 0 || a.r === 7) && (a.c === 0 || a.c === 7) ? 20 : 0;
        const zc = (z.r === 0 || z.r === 7) && (z.c === 0 || z.c === 7) ? 20 : 0;
        return zc + z.flips.length - (ac + a.flips.length);
      });
      const pick = moves[0];
      const after = applyMove(b, pick.r, pick.c, 2, pick.flips);
      setBoard(after);
      playSound('move');
      if (!finishIfDone(after)) {
        if (validMoves(after, 1).length > 0) setTurn(1);
        else runBot(after);
      }
    }, 450);
  };

  const clickCell = (r: number, c: number) => {
    if (over || turn !== 1) return;
    const found = myMoves.find((m) => m.r === r && m.c === c);
    if (!found) return;
    const after = applyMove(board, r, c, 1, found.flips);
    setBoard(after);
    playSound('flip');
    if (!finishIfDone(after)) {
      setTurn(2);
      runBot(after);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>You (Black): <strong className="font-mono tabular-nums">{counts.p1}</strong></span>
        <span>Bot (White): <strong className="font-mono tabular-nums">{counts.p2}</strong></span>
        <button
          type="button"
          onClick={() => {
            setBoard(initBoard());
            setTurn(1);
            setOver(false);
          }}
          className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer"
        >
          Restart
        </button>
      </div>

      <div className="bg-emerald-900 p-2.5 rounded-2xl grid grid-cols-8 gap-1 border-4 border-emerald-950">
        {board.map((row, r) =>
          row.map((cell, c) => {
            const valid = myMoves.some((m) => m.r === r && m.c === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => clickCell(r, c)}
                className="w-10 h-10 bg-emerald-700 hover:bg-emerald-600 rounded flex items-center justify-center cursor-pointer relative"
              >
                {cell !== 0 && (
                  <div className={`w-7 h-7 rounded-full shadow-sm ${cell === 1 ? 'bg-slate-950' : 'bg-white'}`} />
                )}
                {cell === 0 && valid && <div className="w-2.5 h-2.5 rounded-full bg-emerald-300/70" />}
              </button>
            );
          })
        )}
      </div>

      {over && (
        <div className="text-sm font-semibold text-slate-800">
          Final Score: You {counts.p1} — Bot {counts.p2}
        </div>
      )}
    </div>
  );
};

// 48: Checkers (Draughts)
type CheckerPiece = null | { player: 1 | 2; king: boolean };
interface CheckerMove {
  fr: number;
  fc: number;
  tr: number;
  tc: number;
  cap?: [number, number];
}

export const CheckersGame: React.FC<GameProps> = ({ onScore }) => {
  const initBoard = (): CheckerPiece[][] =>
    Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => {
        if ((r + c) % 2 === 0) return null;
        if (r < 3) return { player: 2, king: false };
        if (r > 4) return { player: 1, king: false };
        return null;
      })
    );

  const [board, setBoard] = useState<CheckerPiece[][]>(initBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [wins, setWins] = useState(0);
  const [winner, setWinner] = useState<0 | 1 | 2>(0);

  const getMoves = (b: CheckerPiece[][], player: 1 | 2): CheckerMove[] => {
    const jumps: CheckerMove[] = [];
    const steps: CheckerMove[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p || p.player !== player) continue;
        const dirs = p.king ? [-1, 1] : player === 1 ? [-1] : [1];
        for (const dr of dirs) {
          for (const dc of [-1, 1]) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
              if (!b[nr][nc]) {
                steps.push({ fr: r, fc: c, tr: nr, tc: nc });
              } else if (b[nr][nc]?.player !== player) {
                const jr = r + dr * 2;
                const jc = c + dc * 2;
                if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !b[jr][jc]) {
                  jumps.push({ fr: r, fc: c, tr: jr, tc: jc, cap: [nr, nc] });
                }
              }
            }
          }
        }
      }
    }
    return jumps.length ? jumps : steps;
  };

  const apply = (b: CheckerPiece[][], m: CheckerMove) => {
    const next = b.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
    const p = next[m.fr][m.fc]!;
    next[m.fr][m.fc] = null;
    if (m.cap) next[m.cap[0]][m.cap[1]] = null;
    if ((p.player === 1 && m.tr === 0) || (p.player === 2 && m.tr === 7)) p.king = true;
    next[m.tr][m.tc] = p;
    return next;
  };

  const myMoves = useMemo(() => (turn === 1 ? getMoves(board, 1) : []), [board, turn]);

  const clickSquare = (r: number, c: number) => {
    if (winner || turn !== 1) return;
    const p = board[r][c];
    if (p?.player === 1 && myMoves.some((m) => m.fr === r && m.fc === c)) {
      setSelected([r, c]);
      playSound('click');
      return;
    }
    if (selected) {
      const m = myMoves.find((mv) => mv.fr === selected[0] && mv.fc === selected[1] && mv.tr === r && mv.tc === c);
      if (!m) return;
      const after = apply(board, m);
      setBoard(after);
      setSelected(null);
      playSound(m.cap ? 'score' : 'move');

      const botMoves = getMoves(after, 2);
      if (botMoves.length === 0) {
        setWinner(1);
        const nw = wins + 1;
        setWins(nw);
        onScore(nw);
        playSound('win');
        return;
      }
      setTurn(2);
      setTimeout(() => {
        const pick = botMoves[Math.floor(Math.random() * botMoves.length)];
        const afterBot = apply(after, pick);
        setBoard(afterBot);
        playSound(pick.cap ? 'hit' : 'move');
        if (getMoves(afterBot, 1).length === 0) {
          setWinner(2);
          playSound('lose');
        } else {
          setTurn(1);
        }
      }, 450);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span className="font-medium">{winner === 1 ? 'You Win!' : winner === 2 ? 'Bot Wins!' : turn === 1 ? 'Your Move (Red)' : 'Bot Thinking...'}</span>
        <button
          type="button"
          onClick={() => {
            setBoard(initBoard());
            setSelected(null);
            setTurn(1);
            setWinner(0);
          }}
          className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer"
        >
          Restart
        </button>
      </div>

      <div className="grid grid-cols-8 border-4 border-amber-950 rounded-xl overflow-hidden">
        {board.map((row, r) =>
          row.map((piece, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = selected && myMoves.some((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => clickSquare(r, c)}
                className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center cursor-pointer ${
                  isSel
                    ? 'bg-amber-400'
                    : isTarget
                    ? 'bg-emerald-500'
                    : dark
                    ? 'bg-amber-900'
                    : 'bg-amber-100'
                }`}
              >
                {piece && (
                  <div
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-bold ${
                      piece.player === 1
                        ? 'bg-rose-600 border-rose-300 text-white'
                        : 'bg-slate-900 border-slate-400 text-amber-300'
                    }`}
                  >
                    {piece.king ? 'K' : ''}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// 49: Tabletop Chess
type ChessColor = 'w' | 'b';
type ChessKind = 'P' | 'R' | 'N' | 'B' | 'Q' | 'K';
interface ChessPiece {
  color: ChessColor;
  kind: ChessKind;
}
interface ChessMove {
  fr: number;
  fc: number;
  tr: number;
  tc: number;
}

const CHESS_GLYPHS: Record<string, string> = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};
const PIECE_VALUES: Record<ChessKind, number> = { P: 10, N: 30, B: 32, R: 50, Q: 90, K: 900 };

function createChessBoard(): (ChessPiece | null)[][] {
  const back: ChessKind[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => {
      if (r === 0) return { color: 'b', kind: back[c] };
      if (r === 1) return { color: 'b', kind: 'P' };
      if (r === 6) return { color: 'w', kind: 'P' };
      if (r === 7) return { color: 'w', kind: back[c] };
      return null;
    })
  );
}

function getPseudoMoves(b: (ChessPiece | null)[][], color: ChessColor): ChessMove[] {
  const moves: ChessMove[] = [];
  const inBounds = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p || p.color !== color) continue;

      if (p.kind === 'P') {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        if (inBounds(r + dir, c) && !b[r + dir][c]) {
          moves.push({ fr: r, fc: c, tr: r + dir, tc: c });
          if (r === startRow && !b[r + dir * 2][c]) {
            moves.push({ fr: r, fc: c, tr: r + dir * 2, tc: c });
          }
        }
        for (const dc of [-1, 1]) {
          if (inBounds(r + dir, c + dc) && b[r + dir][c + dc]?.color === (color === 'w' ? 'b' : 'w')) {
            moves.push({ fr: r, fc: c, tr: r + dir, tc: c + dc });
          }
        }
      } else if (p.kind === 'N') {
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && b[nr][nc]?.color !== color) moves.push({ fr: r, fc: c, tr: nr, tc: nc });
        }
      } else if (p.kind === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc) && b[nr][nc]?.color !== color) moves.push({ fr: r, fc: c, tr: nr, tc: nc });
          }
        }
      } else {
        const rays =
          p.kind === 'R'
            ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
            : p.kind === 'B'
            ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
            : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (const [dr, dc] of rays) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            if (!b[nr][nc]) {
              moves.push({ fr: r, fc: c, tr: nr, tc: nc });
            } else {
              if (b[nr][nc]!.color !== color) moves.push({ fr: r, fc: c, tr: nr, tc: nc });
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }
  return moves;
}

function applyChessMove(b: (ChessPiece | null)[][], m: ChessMove) {
  const next = b.map((r) => r.map((c) => (c ? { ...c } : null)));
  const p = next[m.fr][m.fc]!;
  if (p.kind === 'P' && (m.tr === 0 || m.tr === 7)) p.kind = 'Q';
  next[m.tr][m.tc] = p;
  next[m.fr][m.fc] = null;
  return next;
}

function isInCheck(b: (ChessPiece | null)[][], color: ChessColor) {
  let kr = -1;
  let kc = -1;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c]?.color === color && b[r][c]?.kind === 'K') {
        kr = r;
        kc = c;
      }
    }
  }
  if (kr < 0) return true;
  const opp = color === 'w' ? 'b' : 'w';
  return getPseudoMoves(b, opp).some((m) => m.tr === kr && m.tc === kc);
}

function getLegalMoves(b: (ChessPiece | null)[][], color: ChessColor) {
  return getPseudoMoves(b, color).filter((m) => !isInCheck(applyChessMove(b, m), color));
}

export const ChessGame: React.FC<GameProps> = ({ onScore }) => {
  const [board, setBoard] = useState<(ChessPiece | null)[][]>(createChessBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [turn, setTurn] = useState<ChessColor>('w');
  const [wins, setWins] = useState(0);
  const [status, setStatus] = useState('White to move');
  const [over, setOver] = useState(false);

  const legalWhite = useMemo(() => (turn === 'w' ? getLegalMoves(board, 'w') : []), [board, turn]);

  const evalBoard = (b: (ChessPiece | null)[][]) => {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        const centerBonus = (3.5 - Math.abs(3.5 - r) + (3.5 - Math.abs(3.5 - c))) * 0.4;
        const val = PIECE_VALUES[p.kind] + centerBonus;
        score += p.color === 'b' ? val : -val;
      }
    }
    return score;
  };

  const clickSq = (r: number, c: number) => {
    if (over || turn !== 'w') return;
    const p = board[r][c];
    if (p?.color === 'w' && legalWhite.some((m) => m.fr === r && m.fc === c)) {
      setSelected([r, c]);
      playSound('click');
      return;
    }
    if (selected) {
      const m = legalWhite.find((mv) => mv.fr === selected[0] && mv.fc === selected[1] && mv.tr === r && mv.tc === c);
      if (!m) return;
      const afterW = applyChessMove(board, m);
      setBoard(afterW);
      setSelected(null);
      playSound('move');

      const blackMoves = getLegalMoves(afterW, 'b');
      if (blackMoves.length === 0) {
        setOver(true);
        if (isInCheck(afterW, 'b')) {
          const nw = wins + 1;
          setWins(nw);
          onScore(nw);
          setStatus('Checkmate — White wins!');
          playSound('win');
        } else {
          setStatus('Stalemate Draw');
        }
        return;
      }

      setTurn('b');
      setStatus('Black thinking...');
      setTimeout(() => {
        let best = blackMoves[0];
        let bestVal = -99999;
        for (const bm of blackMoves) {
          const afterB = applyChessMove(afterW, bm);
          const sc = evalBoard(afterB) + (Math.random() * 0.5);
          if (sc > bestVal) {
            bestVal = sc;
            best = bm;
          }
        }
        const afterB = applyChessMove(afterW, best);
        setBoard(afterB);
        playSound('move');
        const nextWhite = getLegalMoves(afterB, 'w');
        if (nextWhite.length === 0) {
          setOver(true);
          setStatus(isInCheck(afterB, 'w') ? 'Checkmate — Black wins!' : 'Stalemate Draw');
          playSound('lose');
        } else {
          setTurn('w');
          setStatus(isInCheck(afterB, 'w') ? 'White in Check!' : 'White to move');
        }
      }, 420);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span className="font-medium">{status}</span>
        <button
          type="button"
          onClick={() => {
            setBoard(createChessBoard());
            setSelected(null);
            setTurn('w');
            setStatus('White to move');
            setOver(false);
          }}
          className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer"
        >
          New Game
        </button>
      </div>

      <div className="grid grid-cols-8 border-4 border-slate-800 rounded-xl overflow-hidden">
        {board.map((row, r) =>
          row.map((p, c) => {
            const light = (r + c) % 2 === 0;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = selected && legalWhite.some((m) => m.fr === selected[0] && m.fc === selected[1] && m.tr === r && m.tc === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => clickSq(r, c)}
                className={`w-10 h-10 sm:w-12 sm:h-12 text-2xl sm:text-3xl flex items-center justify-center cursor-pointer relative ${
                  isSel
                    ? 'bg-amber-300'
                    : light
                    ? 'bg-amber-50'
                    : 'bg-slate-600'
                }`}
              >
                {p && <span className={p.color === 'w' ? 'text-slate-900 drop-shadow-sm' : 'text-slate-950'}>{CHESS_GLYPHS[p.color + p.kind]}</span>}
                {isTarget && <span className="absolute w-3 h-3 rounded-full bg-emerald-500/80" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// 50: Nim Sticks
export const NimGame: React.FC<GameProps> = ({ onScore }) => {
  const [piles, setPiles] = useState([1, 3, 5, 7]);
  const [wins, setWins] = useState(0);
  const [status, setStatus] = useState('Take 1+ sticks from one row (avoid taking the last stick)');
  const [over, setOver] = useState(false);

  const reset = () => {
    setPiles([1, 3, 5, 7]);
    setStatus('Your move: click a stick to take it and all sticks to its right');
    setOver(false);
  };

  const takeFrom = (rowIdx: number, remain: number) => {
    if (over) return;
    const next = [...piles];
    next[rowIdx] = remain;
    playSound('click');

    if (next.every((p) => p === 0)) {
      setPiles(next);
      setOver(true);
      setStatus('You took the last stick — Bot wins!');
      playSound('lose');
      return;
    }

    setPiles(next);
    setTimeout(() => {
      // Misère Nim optimal bot
      const nonZero = next.filter((p) => p > 0);
      const allOnes = next.filter((p) => p > 1).length === 0;
      let moveRow = next.findIndex((p) => p > 0);
      let moveVal = next[moveRow] - 1;

      if (!allOnes) {
        const nimSum = next.reduce((a, b) => a ^ b, 0);
        if (nimSum !== 0) {
          for (let i = 0; i < next.length; i++) {
            const target = next[i] ^ nimSum;
            if (target < next[i]) {
              moveRow = i;
              moveVal = target;
              if (next.filter((v, idx) => (idx === i ? target : v) > 1).length === 0) {
                const onesCount = next.filter((v, idx) => (idx === i ? target : v) === 1).length;
                if (onesCount % 2 === 0 && next[i] >= 1) moveVal = target === 1 ? 0 : 1;
              }
              break;
            }
          }
        }
      } else if (nonZero.length > 0) {
        moveRow = next.findIndex((p) => p === 1);
        moveVal = 0;
      }

      next[moveRow] = moveVal;
      setPiles([...next]);
      if (next.every((p) => p === 0)) {
        setOver(true);
        const nw = wins + 1;
        setWins(nw);
        onScore(nw);
        setStatus('Bot took the last stick — You win!');
        playSound('win');
      } else {
        setStatus(`Bot left ${moveVal} in row ${moveRow + 1}. Your move.`);
        playSound('move');
      }
    }, 380);
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>
      <p className="text-sm text-slate-600">{status}</p>
      <div className="flex flex-col gap-3 items-center py-2">
        {piles.map((count, rIdx) => (
          <div key={rIdx} className="flex items-center gap-2 min-h-[2.5rem]">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => takeFrom(rIdx, i)}
                className="w-4 h-10 bg-amber-600 hover:bg-rose-500 rounded-sm border-t-4 border-rose-600 cursor-pointer transition-colors"
                title={`Take ${count - i} stick(s)`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

// 51: Mancala
export const MancalaGame: React.FC<GameProps> = ({ onScore }) => {
  // Pits 0..5 = Player, 6 = Player Store, 7..12 = Bot, 13 = Bot Store
  const [pits, setPits] = useState([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [over, setOver] = useState(false);

  const reset = () => {
    setPits([4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]);
    setTurn(1);
    setOver(false);
  };

  const sow = (state: number[], idx: number, player: 1 | 2) => {
    const next = [...state];
    let seeds = next[idx];
    next[idx] = 0;
    let cur = idx;
    const oppStore = player === 1 ? 13 : 6;
    const myStore = player === 1 ? 6 : 13;

    while (seeds > 0) {
      cur = (cur + 1) % 14;
      if (cur === oppStore) continue;
      next[cur] += 1;
      seeds -= 1;
    }

    const isMyPit = player === 1 ? cur >= 0 && cur <= 5 : cur >= 7 && cur <= 12;
    if (isMyPit && next[cur] === 1) {
      const opposite = 12 - cur;
      if (next[opposite] > 0) {
        next[myStore] += next[opposite] + 1;
        next[cur] = 0;
        next[opposite] = 0;
      }
    }

    const extraTurn = cur === myStore;
    const pEmpty = next.slice(0, 6).every((v) => v === 0);
    const bEmpty = next.slice(7, 13).every((v) => v === 0);
    if (pEmpty || bEmpty) {
      next[6] += next.slice(0, 6).reduce((a, b) => a + b, 0);
      next[13] += next.slice(7, 13).reduce((a, b) => a + b, 0);
      for (let i = 0; i < 6; i++) next[i] = 0;
      for (let i = 7; i < 13; i++) next[i] = 0;
      return { next, extraTurn: false, finished: true };
    }
    return { next, extraTurn, finished: false };
  };

  const runBot = (state: number[]) => {
    setTimeout(() => {
      const options = [7, 8, 9, 10, 11, 12].filter((i) => state[i] > 0);
      if (!options.length) return;
      const pick = options[Math.floor(Math.random() * options.length)];
      const { next, extraTurn, finished } = sow(state, pick, 2);
      setPits(next);
      playSound('move');
      if (finished) {
        setOver(true);
        if (next[6] > next[13]) {
          onScore(next[6]);
          playSound('win');
        } else playSound('lose');
      } else if (extraTurn) {
        runBot(next);
      } else {
        setTurn(1);
      }
    }, 450);
  };

  const clickPit = (idx: number) => {
    if (over || turn !== 1 || pits[idx] === 0) return;
    const { next, extraTurn, finished } = sow(pits, idx, 1);
    setPits(next);
    playSound('score');
    if (finished) {
      setOver(true);
      if (next[6] > next[13]) {
        onScore(next[6]);
        playSound('win');
      } else playSound('lose');
    } else if (!extraTurn) {
      setTurn(2);
      runBot(next);
    }
  };

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>You: <strong className="font-mono tabular-nums">{pits[6]}</strong> · Bot: <strong className="font-mono tabular-nums">{pits[13]}</strong></span>
        <span className="font-medium">{over ? (pits[6] > pits[13] ? 'You Win!' : 'Bot Wins!') : turn === 1 ? 'Your Move' : 'Bot Sowing...'}</span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>

      <div className="w-full bg-amber-900 border-4 border-amber-950 rounded-3xl p-4 grid grid-cols-8 gap-2 text-white">
        <div className="row-span-2 bg-amber-950 rounded-2xl flex flex-col items-center justify-center p-2">
          <span className="text-[11px] text-amber-300">Bot</span>
          <strong className="text-2xl font-mono">{pits[13]}</strong>
        </div>
        {[12, 11, 10, 9, 8, 7].map((i) => (
          <div key={i} className="h-16 bg-amber-950/70 rounded-xl flex items-center justify-center font-mono text-lg font-bold">
            {pits[i]}
          </div>
        ))}
        <div className="row-span-2 bg-amber-950 rounded-2xl flex flex-col items-center justify-center p-2">
          <span className="text-[11px] text-emerald-300">You</span>
          <strong className="text-2xl font-mono">{pits[6]}</strong>
        </div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            disabled={turn !== 1 || pits[i] === 0 || over}
            onClick={() => clickPit(i)}
            className="h-16 bg-amber-700 hover:bg-amber-600 disabled:opacity-50 rounded-xl flex items-center justify-center font-mono text-lg font-bold cursor-pointer"
          >
            {pits[i]}
          </button>
        ))}
      </div>
    </div>
  );
};

// 52: Battleship 8x8
function placeRandomFleet() {
  const grid = Array.from({ length: 8 }, () => Array(8).fill(0));
  const lengths = [4, 3, 3, 2, 2];
  for (const len of lengths) {
    let placed = false;
    while (!placed) {
      const horiz = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horiz ? 8 : 9 - len));
      const c = Math.floor(Math.random() * (horiz ? 9 - len : 8));
      let ok = true;
      for (let i = 0; i < len; i++) {
        if (grid[r + (horiz ? 0 : i)][c + (horiz ? i : 0)] !== 0) ok = false;
      }
      if (ok) {
        for (let i = 0; i < len; i++) {
          grid[r + (horiz ? 0 : i)][c + (horiz ? i : 0)] = 1;
        }
        placed = true;
      }
    }
  }
  return grid;
}

export const BattleshipGame: React.FC<GameProps> = ({ onScore }) => {
  const [enemyShips, setEnemyShips] = useState<number[][]>(placeRandomFleet);
  const [playerShips, setPlayerShips] = useState<number[][]>(placeRandomFleet);
  const [enemyShots, setEnemyShots] = useState<number[][]>(() => Array.from({ length: 8 }, () => Array(8).fill(0)));
  const [playerShots, setPlayerShots] = useState<number[][]>(() => Array.from({ length: 8 }, () => Array(8).fill(0)));
  const [wins, setWins] = useState(0);
  const [winner, setWinner] = useState<0 | 1 | 2>(0);

  const reset = () => {
    setEnemyShips(placeRandomFleet());
    setPlayerShips(placeRandomFleet());
    setEnemyShots(Array.from({ length: 8 }, () => Array(8).fill(0)));
    setPlayerShots(Array.from({ length: 8 }, () => Array(8).fill(0)));
    setWinner(0);
  };

  const countHits = (ships: number[][], shots: number[][]) =>
    ships.flat().filter((s, i) => s === 1 && shots.flat()[i] === 1).length;

  const fire = (r: number, c: number) => {
    if (winner || playerShots[r][c] !== 0) return;
    const nextPS = playerShots.map((row) => [...row]);
    nextPS[r][c] = 1;
    setPlayerShots(nextPS);
    playSound(enemyShips[r][c] === 1 ? 'score' : 'move');

    if (countHits(enemyShips, nextPS) === 14) {
      setWinner(1);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
      return;
    }

    // AI shot
    const open: [number, number][] = [];
    for (let rr = 0; rr < 8; rr++) {
      for (let cc = 0; cc < 8; cc++) {
        if (enemyShots[rr][cc] === 0) open.push([rr, cc]);
      }
    }
    if (open.length) {
      const [ar, ac] = open[Math.floor(Math.random() * open.length)];
      const nextES = enemyShots.map((row) => [...row]);
      nextES[ar][ac] = 1;
      setEnemyShots(nextES);
      if (countHits(playerShips, nextES) === 14) {
        setWinner(2);
        playSound('lose');
      }
    }
  };

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span>{winner === 1 ? 'Enemy Fleet Sunk!' : winner === 2 ? 'Your Fleet Lost!' : 'Fire on Enemy Waters'}</span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Fleet</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <h3 className="text-sm font-semibold mb-2">Enemy Waters ({countHits(enemyShips, playerShots)}/14 hits)</h3>
          <div className="grid grid-cols-8 gap-1">
            {playerShots.map((row, r) =>
              row.map((shot, c) => {
                const hit = shot === 1 && enemyShips[r][c] === 1;
                const miss = shot === 1 && enemyShips[r][c] === 0;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => fire(r, c)}
                    className={`w-8 h-8 rounded text-xs font-bold cursor-pointer ${
                      hit ? 'bg-rose-600 text-white' : miss ? 'bg-slate-300 text-slate-600' : 'bg-sky-900 hover:bg-sky-800 text-sky-200'
                    }`}
                  >
                    {hit ? 'X' : miss ? '·' : ''}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <h3 className="text-sm font-semibold mb-2">Your Fleet ({countHits(playerShips, enemyShots)}/14 hits)</h3>
          <div className="grid grid-cols-8 gap-1">
            {playerShips.map((row, r) =>
              row.map((ship, c) => {
                const shot = enemyShots[r][c] === 1;
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`w-8 h-8 rounded flex items-center justify-center text-xs font-bold ${
                      ship === 1 && shot
                        ? 'bg-rose-600 text-white'
                        : ship === 1
                        ? 'bg-slate-700 text-white'
                        : shot
                        ? 'bg-slate-300 text-slate-600'
                        : 'bg-sky-100'
                    }`}
                  >
                    {shot ? (ship ? 'X' : '·') : ''}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// 53-54: Mastermind (Colors) & Bulls & Cows (Numbers)
const MM_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899'];

export const MastermindGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isNumbers = game.variant === 'numbers';
  const tokens = isNumbers ? ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] : ['0', '1', '2', '3', '4', '5'];

  const makeSecret = useCallback(() => {
    if (isNumbers) {
      const pool = [...tokens].sort(() => Math.random() - 0.5);
      return pool.slice(0, 4);
    }
    return Array.from({ length: 4 }, () => tokens[Math.floor(Math.random() * tokens.length)]);
  }, [isNumbers]);

  const [secret, setSecret] = useState<string[]>(makeSecret);
  const [guess, setGuess] = useState<string[]>(['0', '1', '2', '3']);
  const [history, setHistory] = useState<{ guess: string[]; exact: number; near: number }[]>([]);
  const [won, setWon] = useState(false);

  const reset = () => {
    setSecret(makeSecret());
    setGuess(['0', '1', '2', '3']);
    setHistory([]);
    setWon(false);
  };

  const submit = () => {
    if (won || history.length >= 10) return;
    let exact = 0;
    const sRem: string[] = [];
    const gRem: string[] = [];
    for (let i = 0; i < 4; i++) {
      if (guess[i] === secret[i]) exact++;
      else {
        sRem.push(secret[i]);
        gRem.push(guess[i]);
      }
    }
    let near = 0;
    for (const g of gRem) {
      const idx = sRem.indexOf(g);
      if (idx >= 0) {
        near++;
        sRem.splice(idx, 1);
      }
    }
    const nextHist = [...history, { guess: [...guess], exact, near }];
    setHistory(nextHist);
    if (exact === 4) {
      setWon(true);
      onScore(nextHist.length, true);
      playSound('win');
    } else {
      playSound('click');
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <span>Tries: <strong className="font-mono tabular-nums">{history.length} / 10</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Code</button>
      </div>

      <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
        {history.map((h, i) => (
          <div key={i} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <div className="flex gap-2">
              {h.guess.map((tok, j) =>
                isNumbers ? (
                  <span key={j} className="w-8 h-8 rounded-lg bg-slate-900 text-white font-mono font-bold flex items-center justify-center">
                    {tok}
                  </span>
                ) : (
                  <span key={j} className="w-7 h-7 rounded-full border border-white shadow-sm" style={{ backgroundColor: MM_COLORS[Number(tok)] }} />
                )
              )}
            </div>
            <span className="text-xs font-mono text-slate-700">
              {isNumbers ? `${h.exact} Bulls · ${h.near} Cows` : `${h.exact} Exact · ${h.near} Color`}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
        <div className="flex gap-2">
          {guess.map((tok, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                const next = [...guess];
                next[idx] = String((Number(tok) + 1) % tokens.length);
                setGuess(next);
              }}
              className="w-11 h-11 rounded-xl border border-slate-300 flex items-center justify-center font-mono font-bold cursor-pointer"
              style={!isNumbers ? { backgroundColor: MM_COLORS[Number(tok)] } : undefined}
            >
              {isNumbers ? tok : ''}
            </button>
          ))}
        </div>
        <button type="button" onClick={submit} className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium cursor-pointer">
          Guess
        </button>
      </div>

      {(won || history.length >= 10) && (
        <p className="text-sm font-semibold text-center text-slate-800">
          {won ? `Cracked in ${history.length} tries!` : `Secret was ${secret.join(' ')}`}
        </p>
      )}
    </div>
  );
};

// 55: Dots & Boxes (4x4 boxes = 5x5 dots)
export const DotsBoxesGame: React.FC<GameProps> = ({ onScore }) => {
  const N = 4; // 4x4 boxes
  const [hEdges, setHEdges] = useState<boolean[][]>(() => Array.from({ length: N + 1 }, () => Array(N).fill(false)));
  const [vEdges, setVEdges] = useState<boolean[][]>(() => Array.from({ length: N }, () => Array(N + 1).fill(false)));
  const [boxes, setBoxes] = useState<number[][]>(() => Array.from({ length: N }, () => Array(N).fill(0)));
  const [turn, setTurn] = useState<1 | 2>(1);

  const reset = () => {
    setHEdges(Array.from({ length: N + 1 }, () => Array(N).fill(false)));
    setVEdges(Array.from({ length: N }, () => Array(N + 1).fill(false)));
    setBoxes(Array.from({ length: N }, () => Array(N).fill(0)));
    setTurn(1);
  };

  const countCompleted = (h: boolean[][], v: boolean[][], bx: number[][], player: number) => {
    let claimed = 0;
    const nextB = bx.map((r) => [...r]);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (nextB[r][c] === 0 && h[r][c] && h[r + 1][c] && v[r][c] && v[r][c + 1]) {
          nextB[r][c] = player;
          claimed++;
        }
      }
    }
    return { nextB, claimed };
  };

  const botTurn = (h: boolean[][], v: boolean[][], bx: number[][]) => {
    setTimeout(() => {
      const avail: { type: 'h' | 'v'; r: number; c: number }[] = [];
      for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) if (!h[r][c]) avail.push({ type: 'h', r, c });
      for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) if (!v[r][c]) avail.push({ type: 'v', r, c });
      if (!avail.length) return;

      // Prefer closing a box
      let chosen = avail[Math.floor(Math.random() * avail.length)];
      for (const mv of avail) {
        const nh = h.map((r) => [...r]);
        const nv = v.map((r) => [...r]);
        if (mv.type === 'h') nh[mv.r][mv.c] = true;
        else nv[mv.r][mv.c] = true;
        if (countCompleted(nh, nv, bx, 2).claimed > 0) {
          chosen = mv;
          break;
        }
      }

      const nh = h.map((r) => [...r]);
      const nv = v.map((r) => [...r]);
      if (chosen.type === 'h') nh[chosen.r][chosen.c] = true;
      else nv[chosen.r][chosen.c] = true;
      const { nextB, claimed } = countCompleted(nh, nv, bx, 2);
      setHEdges(nh);
      setVEdges(nv);
      setBoxes(nextB);
      playSound('move');
      if (nextB.flat().every((b) => b !== 0)) {
        const p1 = nextB.flat().filter((b) => b === 1).length;
        onScore(p1);
      } else if (claimed > 0) {
        botTurn(nh, nv, nextB);
      } else {
        setTurn(1);
      }
    }, 360);
  };

  const claimEdge = (type: 'h' | 'v', r: number, c: number) => {
    if (turn !== 1) return;
    if (type === 'h' && hEdges[r][c]) return;
    if (type === 'v' && vEdges[r][c]) return;

    const nh = hEdges.map((row) => [...row]);
    const nv = vEdges.map((row) => [...row]);
    if (type === 'h') nh[r][c] = true;
    else nv[r][c] = true;

    const { nextB, claimed } = countCompleted(nh, nv, boxes, 1);
    setHEdges(nh);
    setVEdges(nv);
    setBoxes(nextB);
    playSound(claimed > 0 ? 'score' : 'click');

    if (nextB.flat().every((b) => b !== 0)) {
      const p1 = nextB.flat().filter((b) => b === 1).length;
      onScore(p1);
      playSound('win');
      return;
    }
    if (claimed === 0) {
      setTurn(2);
      botTurn(nh, nv, nextB);
    }
  };

  const p1Score = boxes.flat().filter((b) => b === 1).length;
  const p2Score = boxes.flat().filter((b) => b === 2).length;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>You: <strong className="font-mono">{p1Score}</strong> · Bot: <strong className="font-mono">{p2Score}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 select-none">
        {Array.from({ length: N * 2 + 1 }, (_, gr) => {
          const isDotRow = gr % 2 === 0;
          const r = Math.floor(gr / 2);
          return (
            <div key={gr} className="flex items-center">
              {Array.from({ length: N * 2 + 1 }, (_, gc) => {
                const isDotCol = gc % 2 === 0;
                const c = Math.floor(gc / 2);
                if (isDotRow && isDotCol) {
                  return <div key={gc} className="w-3 h-3 rounded-full bg-slate-900" />;
                }
                if (isDotRow && !isDotCol) {
                  const active = hEdges[r][c];
                  return (
                    <button
                      key={gc}
                      type="button"
                      onClick={() => claimEdge('h', r, c)}
                      className={`w-12 h-3 rounded cursor-pointer ${active ? 'bg-slate-900' : 'bg-slate-200 hover:bg-amber-300'}`}
                    />
                  );
                }
                if (!isDotRow && isDotCol) {
                  const active = vEdges[r][c];
                  return (
                    <button
                      key={gc}
                      type="button"
                      onClick={() => claimEdge('v', r, c)}
                      className={`w-3 h-12 rounded cursor-pointer ${active ? 'bg-slate-900' : 'bg-slate-200 hover:bg-amber-300'}`}
                    />
                  );
                }
                const owner = boxes[r][c];
                return (
                  <div
                    key={gc}
                    className={`w-12 h-12 flex items-center justify-center font-bold text-sm ${
                      owner === 1 ? 'bg-emerald-100 text-emerald-800' : owner === 2 ? 'bg-rose-100 text-rose-800' : ''
                    }`}
                  >
                    {owner === 1 ? 'You' : owner === 2 ? 'Bot' : ''}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 56: Hex Connection 7x7
export const HexGame: React.FC<GameProps> = ({ onScore }) => {
  const N = 7;
  const [board, setBoard] = useState<number[][]>(() => Array.from({ length: N }, () => Array(N).fill(0)));
  const [winner, setWinner] = useState(0);
  const [wins, setWins] = useState(0);

  const hasPath = (b: number[][], player: number) => {
    const seen = new Set<string>();
    const queue: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const r = player === 1 ? i : 0;
      const c = player === 1 ? 0 : i;
      if (b[r][c] === player) {
        seen.add(`${r},${c}`);
        queue.push([r, c]);
      }
    }
    const dirs = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]];
    while (queue.length) {
      const [r, c] = queue.shift()!;
      if ((player === 1 && c === N - 1) || (player === 2 && r === N - 1)) return true;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N && b[nr][nc] === player && !seen.has(`${nr},${nc}`)) {
          seen.add(`${nr},${nc}`);
          queue.push([nr, nc]);
        }
      }
    }
    return false;
  };

  const reset = () => {
    setBoard(Array.from({ length: N }, () => Array(N).fill(0)));
    setWinner(0);
  };

  const playHex = (r: number, c: number) => {
    if (winner || board[r][c] !== 0) return;
    const next = board.map((row) => [...row]);
    next[r][c] = 1;
    playSound('click');
    if (hasPath(next, 1)) {
      setBoard(next);
      setWinner(1);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
      return;
    }

    const empties: [number, number][] = [];
    for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) if (next[rr][cc] === 0) empties.push([rr, cc]);
    if (empties.length) {
      const [br, bc] = empties[Math.floor(Math.random() * empties.length)];
      next[br][bc] = 2;
      if (hasPath(next, 2)) {
        setWinner(2);
        playSound('lose');
      }
    }
    setBoard(next);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span>{winner === 1 ? 'Amber Connected Left-to-Right!' : winner === 2 ? 'Blue Connected Top-to-Bottom!' : 'Connect Left ↔ Right (Amber)'}</span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>

      <div className="bg-slate-900 p-4 rounded-2xl overflow-x-auto max-w-full">
        {board.map((row, r) => (
          <div key={r} className="flex gap-1.5 mb-1.5" style={{ marginLeft: `${r * 16}px` }}>
            {row.map((cell, c) => (
              <button
                key={c}
                type="button"
                onClick={() => playHex(r, c)}
                className={`w-9 h-9 rounded-lg font-bold cursor-pointer transition-colors ${
                  cell === 1
                    ? 'bg-amber-400 text-slate-950'
                    : cell === 2
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-700 hover:bg-slate-600'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

// 57: Fox & Hounds
export const FoxHoundsGame: React.FC<GameProps> = ({ onScore }) => {
  const [fox, setFox] = useState<[number, number]>([7, 4]);
  const [hounds, setHounds] = useState<[number, number][]>([[0, 1], [0, 3], [0, 5], [0, 7]]);
  const [wins, setWins] = useState(0);
  const [status, setStatus] = useState('Reach Row 0 as the Amber Fox!');
  const [over, setOver] = useState(false);

  const reset = () => {
    setFox([7, 4]);
    setHounds([[0, 1], [0, 3], [0, 5], [0, 7]]);
    setStatus('Reach Row 0 as the Amber Fox!');
    setOver(false);
  };

  const isOccupied = (r: number, c: number, f: [number, number], hs: [number, number][]) =>
    (f[0] === r && f[1] === c) || hs.some((h) => h[0] === r && h[1] === c);

  const foxMoves = useMemo(() => {
    const list: [number, number][] = [];
    for (const dr of [-1, 1]) {
      for (const dc of [-1, 1]) {
        const nr = fox[0] + dr;
        const nc = fox[1] + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !isOccupied(nr, nc, fox, hounds)) {
          list.push([nr, nc]);
        }
      }
    }
    return list;
  }, [fox, hounds]);

  const moveFox = (r: number, c: number) => {
    if (over || !foxMoves.some(([fr, fc]) => fr === r && fc === c)) return;
    const nextFox: [number, number] = [r, c];
    setFox(nextFox);
    playSound('move');
    if (r === 0) {
      setOver(true);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      setStatus('Fox Escaped — You Win!');
      playSound('win');
      return;
    }

    // Move one hound downward toward fox
    const cand: { idx: number; nr: number; nc: number }[] = [];
    hounds.forEach(([hr, hc], idx) => {
      for (const dc of [-1, 1]) {
        const nr = hr + 1;
        const nc = hc + dc;
        if (nr < 8 && nc >= 0 && nc < 8 && !isOccupied(nr, nc, nextFox, hounds)) {
          cand.push({ idx, nr, nc });
        }
      }
    });
    if (cand.length === 0) {
      setOver(true);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      setStatus('Hounds Blocked — You Win!');
      playSound('win');
      return;
    }
    cand.sort((a, b) => Math.hypot(a.nr - nextFox[0], a.nc - nextFox[1]) - Math.hypot(b.nr - nextFox[0], b.nc - nextFox[1]));
    const pick = cand[0];
    const nextHounds = hounds.map((h, i) => (i === pick.idx ? ([pick.nr, pick.nc] as [number, number]) : h));
    setHounds(nextHounds);

    // Check if fox trapped
    const trapped = [-1, 1].every((dr) =>
      [-1, 1].every((dc) => {
        const tr = nextFox[0] + dr;
        const tc = nextFox[1] + dc;
        return tr < 0 || tr >= 8 || tc < 0 || tc >= 8 || isOccupied(tr, tc, nextFox, nextHounds);
      })
    );
    if (trapped) {
      setOver(true);
      setStatus('Fox Trapped — Hounds Win!');
      playSound('lose');
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <span className="font-medium">{status}</span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>
      <div className="grid grid-cols-8 border-4 border-slate-800 rounded-xl overflow-hidden">
        {Array.from({ length: 8 }, (_, r) =>
          Array.from({ length: 8 }, (_, c) => {
            const dark = (r + c) % 2 === 1;
            const isFox = fox[0] === r && fox[1] === c;
            const isHound = hounds.some((h) => h[0] === r && h[1] === c);
            const canGo = !over && foxMoves.some(([fr, fc]) => fr === r && fc === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => moveFox(r, c)}
                className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center cursor-pointer ${
                  canGo ? 'bg-emerald-500' : dark ? 'bg-slate-700' : 'bg-slate-100'
                }`}
              >
                {isFox && <div className="w-7 h-7 rounded-full bg-amber-400 border-2 border-white font-bold text-xs flex items-center justify-center">F</div>}
                {isHound && <div className="w-7 h-7 rounded-full bg-slate-950 border-2 border-slate-400 text-white font-bold text-xs flex items-center justify-center">H</div>}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

// 58: Nine Men's Morris (simplified full 24-node mill duel)
const MORRIS_COORDS: [number, number][] = [
  [0, 0], [3, 0], [6, 0],
  [1, 1], [3, 1], [5, 1],
  [2, 2], [3, 2], [4, 2],
  [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3],
  [2, 4], [3, 4], [4, 4],
  [1, 5], [3, 5], [5, 5],
  [0, 6], [3, 6], [6, 6],
];
const MORRIS_MILLS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
  [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23],
];
const MORRIS_ADJ: Record<number, number[]> = {
  0: [1, 9], 1: [0, 2, 4], 2: [1, 14],
  3: [4, 10], 4: [1, 3, 5, 7], 5: [4, 13],
  6: [7, 11], 7: [4, 6, 8], 8: [7, 12],
  9: [0, 10, 21], 10: [3, 9, 11, 18], 11: [6, 10, 15],
  12: [8, 13, 17], 13: [5, 12, 14, 20], 14: [2, 13, 23],
  15: [11, 16], 16: [15, 17, 19], 17: [12, 16],
  18: [10, 19], 19: [16, 18, 20, 22], 20: [13, 19],
  21: [9, 22], 22: [19, 21, 23], 23: [14, 22],
};

export const MorrisGame: React.FC<GameProps> = ({ onScore }) => {
  const [nodes, setNodes] = useState<(0 | 1 | 2)[]>(Array(24).fill(0));
  const [placed, setPlaced] = useState({ p1: 0, p2: 0 });
  const [removing, setRemoving] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [wins, setWins] = useState(0);
  const [status, setStatus] = useState('Place pieces (9 each) to form lines of 3');

  const formsMill = (b: (0 | 1 | 2)[], idx: number, player: 1 | 2) =>
    MORRIS_MILLS.some((m) => m.includes(idx) && m.every((n) => b[n] === player));

  const reset = () => {
    setNodes(Array(24).fill(0));
    setPlaced({ p1: 0, p2: 0 });
    setRemoving(false);
    setSelected(null);
    setStatus('Place pieces (9 each) to form lines of 3');
  };

  const botTurn = (b: (0 | 1 | 2)[], pl: { p1: number; p2: number }) => {
    setTimeout(() => {
      const next = [...b] as (0 | 1 | 2)[];
      let nextPlaced = { ...pl };
      if (nextPlaced.p2 < 9) {
        const empties = next.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
        if (!empties.length) return;
        const pick = empties[Math.floor(Math.random() * empties.length)];
        next[pick] = 2;
        nextPlaced = { ...nextPlaced, p2: nextPlaced.p2 + 1 };
        if (formsMill(next, pick, 2)) {
          const p1s = next.map((v, i) => (v === 1 ? i : -1)).filter((i) => i >= 0);
          if (p1s.length) next[p1s[0]] = 0;
        }
      } else {
        const moves: [number, number][] = [];
        next.forEach((v, i) => {
          if (v === 2) MORRIS_ADJ[i].forEach((n) => next[n] === 0 && moves.push([i, n]));
        });
        if (!moves.length) {
          const nw = wins + 1;
          setWins(nw);
          onScore(nw);
          setStatus('Bot immobilized — You Win!');
          playSound('win');
          return;
        }
        const [f, t] = moves[Math.floor(Math.random() * moves.length)];
        next[f] = 0;
        next[t] = 2;
      }
      setNodes(next);
      setPlaced(nextPlaced);
      playSound('move');
      if (nextPlaced.p1 >= 9 && next.filter((v) => v === 1).length < 3) {
        setStatus('Bot reduced your pieces below 3 — Bot Wins!');
        playSound('lose');
      } else {
        setStatus(nextPlaced.p1 < 9 ? `Place piece (${9 - nextPlaced.p1} left)` : 'Slide a piece to an adjacent node');
      }
    }, 380);
  };

  const clickNode = (idx: number) => {
    if (removing) {
      if (nodes[idx] === 2) {
        const next = [...nodes] as (0 | 1 | 2)[];
        next[idx] = 0;
        setNodes(next);
        setRemoving(false);
        playSound('score');
        if (placed.p2 >= 9 && next.filter((v) => v === 2).length < 3) {
          const nw = wins + 1;
          setWins(nw);
          onScore(nw);
          setStatus('You Win!');
          playSound('win');
        } else {
          botTurn(next, placed);
        }
      }
      return;
    }

    if (placed.p1 < 9) {
      if (nodes[idx] !== 0) return;
      const next = [...nodes] as (0 | 1 | 2)[];
      next[idx] = 1;
      const np = { ...placed, p1: placed.p1 + 1 };
      setNodes(next);
      setPlaced(np);
      playSound('click');
      if (formsMill(next, idx, 1) && next.some((v) => v === 2)) {
        setRemoving(true);
        setStatus('Mill formed! Click a Bot piece to remove it.');
      } else {
        botTurn(next, np);
      }
    } else {
      if (nodes[idx] === 1) {
        setSelected(idx);
        return;
      }
      if (selected !== null && nodes[idx] === 0 && MORRIS_ADJ[selected].includes(idx)) {
        const next = [...nodes] as (0 | 1 | 2)[];
        next[selected] = 0;
        next[idx] = 1;
        setNodes(next);
        setSelected(null);
        playSound('move');
        if (formsMill(next, idx, 1) && next.some((v) => v === 2)) {
          setRemoving(true);
          setStatus('Mill formed! Click a Bot piece to remove it.');
        } else {
          botTurn(next, placed);
        }
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Wins: <strong className="font-mono tabular-nums">{wins}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>
      <p className="text-xs font-medium text-slate-700">{status}</p>

      <div className="relative w-80 h-80 bg-amber-50 border-2 border-amber-900 rounded-2xl p-4">
        <svg viewBox="0 0 60 60" className="w-full h-full stroke-amber-900" fill="none" strokeWidth="1.2">
          <rect x="4" y="4" width="52" height="52" />
          <rect x="13" y="13" width="34" height="34" />
          <rect x="22" y="22" width="16" height="16" />
          <line x1="30" y1="4" x2="30" y2="22" />
          <line x1="30" y1="38" x2="30" y2="56" />
          <line x1="4" y1="30" x2="22" y2="30" />
          <line x1="38" y1="30" x2="56" y2="30" />
        </svg>
        {MORRIS_COORDS.map(([gx, gy], idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => clickNode(idx)}
            className={`absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-2 cursor-pointer transition-transform ${
              nodes[idx] === 1
                ? selected === idx
                  ? 'bg-emerald-500 border-slate-900 scale-110'
                  : 'bg-slate-900 border-white'
                : nodes[idx] === 2
                ? 'bg-rose-600 border-white'
                : 'bg-amber-200 border-amber-900 hover:scale-110'
            }`}
            style={{ left: `${10 + (gx / 6) * 80}%`, top: `${10 + (gy / 6) * 80}%` }}
          />
        ))}
      </div>
    </div>
  );
};

// 59: Outpost Defense (2D Trench Defense)
export const TrenchDefenseGame: React.FC<GameProps> = ({ onScore }) => {
  const [gold, setGold] = useState(100);
  const [hp, setHp] = useState(100);
  const [wave, setWave] = useState(1);
  const [selectedUnit, setSelectedUnit] = useState<'rifle' | 'sniper' | 'mortar'>('rifle');
  const [defenders, setDefenders] = useState<{ id: number; lane: number; type: 'rifle' | 'sniper' | 'mortar'; cd: number }[]>([]);
  const [enemies, setEnemies] = useState<{ id: number; lane: number; x: number; hp: number }[]>([]);
  const [over, setOver] = useState(false);

  const stateRef = useRef({ gold: 100, hp: 100, wave: 1, defenders: [] as typeof defenders, enemies: [] as typeof enemies, tick: 0, over: false });

  const COSTS = { rifle: 40, sniper: 70, mortar: 110 };

  const reset = () => {
    stateRef.current = { gold: 100, hp: 100, wave: 1, defenders: [], enemies: [], tick: 0, over: false };
    setGold(100);
    setHp(100);
    setWave(1);
    setDefenders([]);
    setEnemies([]);
    setOver(false);
  };

  useEffect(() => {
    const loop = setInterval(() => {
      const s = stateRef.current;
      if (s.over) return;
      s.tick += 1;

      if (s.tick % 16 === 0) {
        s.enemies.push({
          id: Math.random(),
          lane: Math.floor(Math.random() * 3),
          x: 96,
          hp: 25 + s.wave * 10,
        });
      }
      if (s.tick % 140 === 0) {
        s.wave += 1;
        setWave(s.wave);
        onScore(s.wave);
      }

      // Defenders fire
      for (const d of s.defenders) {
        if (d.cd > 0) {
          d.cd -= 1;
          continue;
        }
        const target = s.enemies.find((e) => e.lane === d.lane && e.x > 12);
        if (target) {
          if (d.type === 'mortar') {
            s.enemies.filter((e) => e.lane === d.lane).forEach((e) => (e.hp -= 18));
            d.cd = 18;
          } else {
            target.hp -= d.type === 'sniper' ? 30 : 12;
            d.cd = d.type === 'sniper' ? 14 : 7;
          }
        }
      }

      const alive: typeof s.enemies = [];
      for (const e of s.enemies) {
        if (e.hp <= 0) {
          s.gold += 15;
          continue;
        }
        e.x -= 1.3 + s.wave * 0.1;
        if (e.x <= 8) {
          s.hp -= 15;
          playSound('hit');
          if (s.hp <= 0) {
            s.hp = 0;
            s.over = true;
            setOver(true);
            playSound('lose');
          }
        } else {
          alive.push(e);
        }
      }
      s.enemies = alive;
      s.gold += 0.4;

      setGold(Math.floor(s.gold));
      setHp(s.hp);
      setDefenders([...s.defenders]);
      setEnemies([...s.enemies]);
    }, 140);
    return () => clearInterval(loop);
  }, [onScore]);

  const deploy = (lane: number) => {
    const s = stateRef.current;
    const cost = COSTS[selectedUnit];
    if (s.over || s.gold < cost) return;
    s.gold -= cost;
    s.defenders.push({ id: Math.random(), lane, type: selectedUnit, cd: 0 });
    setGold(Math.floor(s.gold));
    setDefenders([...s.defenders]);
    playSound('click');
  };

  return (
    <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>HP: <strong className="font-mono text-emerald-700">{hp}/100</strong></span>
        <span>Gold: <strong className="font-mono text-amber-600">{gold}</strong></span>
        <span>Wave: <strong className="font-mono">{wave}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset</button>
      </div>

      <div className="flex gap-2">
        {(['rifle', 'sniper', 'mortar'] as const).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setSelectedUnit(u)}
            className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
              selectedUnit === u ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {u === 'rifle' ? 'Rifle (40g)' : u === 'sniper' ? 'Sniper (70g)' : 'Mortar (110g)'}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2 bg-slate-900 p-3 rounded-xl">
        {[0, 1, 2].map((lane) => (
          <div key={lane} className="relative h-16 bg-slate-800 rounded-lg flex items-center px-2 overflow-hidden">
            <button
              type="button"
              onClick={() => deploy(lane)}
              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium rounded-md z-10 cursor-pointer"
            >
              + Deploy ({defenders.filter((d) => d.lane === lane).length})
            </button>
            {enemies
              .filter((e) => e.lane === lane)
              .map((e) => (
                <div
                  key={e.id}
                  className="absolute w-6 h-6 rounded-full bg-rose-500 border border-white flex items-center justify-center text-[10px] text-white font-mono"
                  style={{ left: `${e.x}%` }}
                >
                  {e.hp}
                </div>
              ))}
          </div>
        ))}
      </div>

      {over && <p className="text-center text-sm font-semibold text-rose-700">Outpost Breached at Wave {wave}!</p>}
    </div>
  );
};

// 60: Crown & Council (Kingdom Reign)
const DECREES = [
  { text: 'Build granaries across the western shires before winter?', yes: { gold: -15, food: 22, people: 8, army: 0 }, no: { gold: 5, food: -12, people: -8, army: 0 } },
  { text: 'Recruit border rangers to patrol the mountain passes?', yes: { gold: -12, food: -6, people: 4, army: 18 }, no: { gold: 8, food: 0, people: -6, army: -14 } },
  { text: 'Host a harvest festival to lift town morale?', yes: { gold: -14, food: -10, people: 20, army: 0 }, no: { gold: 6, food: 5, people: -12, army: 0 } },
  { text: 'Raise merchant tariffs on silver imports?', yes: { gold: 22, food: 0, people: -14, army: 0 }, no: { gold: -8, food: 0, people: 10, army: 0 } },
  { text: 'Open the royal reserves to feed drought-hit villages?', yes: { gold: -5, food: -18, people: 22, army: 0 }, no: { gold: 0, food: 12, people: -20, army: -5 } },
  { text: 'Commission steel halberds for the citadel watch?', yes: { gold: -18, food: 0, people: 0, army: 20 }, no: { gold: 10, food: 0, people: 0, army: -12 } },
];

export const KingdomReignGame: React.FC<GameProps> = ({ onScore }) => {
  const [meters, setMeters] = useState({ gold: 50, food: 50, people: 50, army: 50 });
  const [years, setYears] = useState(1);
  const [idx, setIdx] = useState(0);
  const [over, setOver] = useState(false);

  const cur = DECREES[idx % DECREES.length];

  const reset = () => {
    setMeters({ gold: 50, food: 50, people: 50, army: 50 });
    setYears(1);
    setIdx(0);
    setOver(false);
  };

  const decide = (approve: boolean) => {
    if (over) return;
    const d = approve ? cur.yes : cur.no;
    const next = {
      gold: Math.max(0, Math.min(100, meters.gold + d.gold)),
      food: Math.max(0, Math.min(100, meters.food + d.food)),
      people: Math.max(0, Math.min(100, meters.people + d.people)),
      army: Math.max(0, Math.min(100, meters.army + d.army)),
    };
    setMeters(next);
    if (Object.values(next).some((v) => v <= 0 || v >= 100)) {
      setOver(true);
      onScore(years);
      playSound('lose');
    } else {
      const ny = years + 1;
      setYears(ny);
      onScore(ny);
      setIdx((i) => i + 1);
      playSound('click');
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between text-sm">
        <span>Year <strong className="font-mono tabular-nums">{years}</strong> of Reign</span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Crown</button>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        {(['gold', 'food', 'people', 'army'] as const).map((k) => (
          <div key={k} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
            <div className="flex justify-between capitalize font-semibold mb-1">
              <span>{k}</span>
              <span className="font-mono">{meters[k]}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-slate-900" style={{ width: `${meters[k]}%` }} />
            </div>
          </div>
        ))}
      </div>

      {over ? (
        <div className="text-center py-4">
          <p className="font-semibold text-rose-700 mb-3">A pillar fell out of balance after {years} years.</p>
          <button type="button" onClick={reset} className="px-5 py-2 bg-slate-900 text-white rounded-xl text-sm cursor-pointer">
            Begin New Reign
          </button>
        </div>
      ) : (
        <>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-base font-medium text-amber-950 text-center">
            {cur.text}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => decide(false)} className="py-3 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold text-sm cursor-pointer">
              Decline
            </button>
            <button type="button" onClick={() => decide(true)} className="py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-sm cursor-pointer">
              Approve
            </button>
          </div>
        </>
      )}
    </div>
  );
};
