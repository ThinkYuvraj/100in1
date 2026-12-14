import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw } from 'lucide-react';
import { GameProps } from './types';
import { playSound } from '../utils/sound';

// Shared Canvas Arcade Wrapper
const ArcadeFrame: React.FC<{
  score: number;
  scoreLabel: string;
  lives?: number;
  phase: 'READY' | 'PLAYING' | 'GAMEOVER';
  title: string;
  hint: string;
  onStart: () => void;
  children: React.ReactNode;
}> = ({ score, scoreLabel, lives, phase, title, hint, onStart, children }) => (
  <div className="w-full max-w-2xl flex flex-col items-center gap-3">
    <div className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-900 text-slate-100 rounded-xl border border-slate-800">
      <div className="flex items-center gap-4 text-sm">
        <span>
          {scoreLabel}: <strong className="font-mono tabular-nums text-amber-400">{score}</strong>
        </span>
        {lives !== undefined && (
          <span>
            Lives: <strong className="font-mono tabular-nums text-emerald-400">{lives}</strong>
          </span>
        )}
      </div>
      <span className="text-xs text-slate-400">
        {phase === 'PLAYING' ? 'Active' : phase === 'READY' ? 'Ready' : 'Finished'}
      </span>
    </div>

    <div className="relative w-full flex justify-center bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-sm">
      {children}
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-white">
          <h2 className="text-2xl font-bold font-display mb-1">
            {phase === 'READY' ? title : 'Game Over'}
          </h2>
          <p className="text-sm text-slate-300 max-w-sm mb-4">
            {phase === 'READY' ? hint : `Final ${scoreLabel}: ${score}`}
          </p>
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {phase === 'READY' ? <Play className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
            <span>{phase === 'READY' ? 'Start Game' : 'Play Again'}</span>
          </button>
        </div>
      )}
    </div>
  </div>
);

// 1-3: Snake Engine (classic, portal, maze)
export const SnakeGame: React.FC<GameProps> = ({ game, onScore }) => {
  const variant = game.variant as 'classic' | 'portal' | 'maze';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    snake: [{ x: 10, y: 10 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    bonus: null as { x: number; y: number; ttl: number } | null,
    walls: [] as { x: number; y: number }[],
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const GRID = 20;

  const spawnFood = (snake: { x: number; y: number }[], walls: { x: number; y: number }[]) => {
    for (let i = 0; i < 200; i++) {
      const fx = Math.floor(Math.random() * GRID);
      const fy = Math.floor(Math.random() * GRID);
      if (
        !snake.some((s) => s.x === fx && s.y === fy) &&
        !walls.some((w) => w.x === fx && w.y === fy)
      ) {
        return { x: fx, y: fy };
      }
    }
    return { x: 0, y: 0 };
  };

  const buildWalls = (lvl: number) => {
    if (variant !== 'maze') return [];
    const w: { x: number; y: number }[] = [];
    for (let i = 4; i <= 7; i++) {
      w.push({ x: i, y: 5 }, { x: 19 - i, y: 14 });
    }
    if (lvl >= 5) {
      for (let y = 7; y <= 12; y++) {
        if (y !== 9 && y !== 10) w.push({ x: 9, y });
      }
    }
    return w;
  };

  const start = useCallback(() => {
    const walls = buildWalls(0);
    const snake = [
      { x: 6, y: 10 },
      { x: 5, y: 10 },
      { x: 4, y: 10 },
    ];
    stateRef.current = {
      snake,
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: spawnFood(snake, walls),
      bonus: null,
      walls,
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, [variant]);

  const setDir = useCallback((dx: number, dy: number) => {
    const s = stateRef.current;
    if (s.dir.x + dx === 0 && s.dir.y + dy === 0) return;
    s.nextDir = { x: dx, y: dy };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setDir(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setDir(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setDir(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setDir(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDir]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const s = stateRef.current;
      const cell = canvas.width / GRID;
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle grid
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(canvas.width, i * cell);
        ctx.stroke();
      }

      // Walls
      ctx.fillStyle = '#64748B';
      for (const w of s.walls) {
        ctx.fillRect(w.x * cell + 2, w.y * cell + 2, cell - 4, cell - 4);
      }

      // Food
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc((s.food.x + 0.5) * cell, (s.food.y + 0.5) * cell, cell * 0.36, 0, Math.PI * 2);
      ctx.fill();

      // Bonus fruit
      if (s.bonus) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc((s.bonus.x + 0.5) * cell, (s.bonus.y + 0.5) * cell, cell * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snake
      s.snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#34D399' : '#10B981';
        ctx.fillRect(seg.x * cell + 2, seg.y * cell + 2, cell - 4, cell - 4);
      });
    };

    const tick = setInterval(() => {
      const s = stateRef.current;
      if (s.phase !== 'PLAYING') {
        draw();
        return;
      }
      s.dir = s.nextDir;
      let nx = s.snake[0].x + s.dir.x;
      let ny = s.snake[0].y + s.dir.y;

      if (variant === 'portal') {
        nx = (nx + GRID) % GRID;
        ny = (ny + GRID) % GRID;
      } else if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
        s.phase = 'GAMEOVER';
        setPhase('GAMEOVER');
        playSound('lose');
        onScore(s.score);
        draw();
        return;
      }

      if (
        s.walls.some((w) => w.x === nx && w.y === ny) ||
        s.snake.some((seg) => seg.x === nx && seg.y === ny)
      ) {
        s.phase = 'GAMEOVER';
        setPhase('GAMEOVER');
        playSound('lose');
        onScore(s.score);
        draw();
        return;
      }

      const nextSnake = [{ x: nx, y: ny }, ...s.snake];
      let ate = false;
      if (nx === s.food.x && ny === s.food.y) {
        ate = true;
        s.score += 10;
        if (variant === 'maze') {
          s.walls = buildWalls(s.score / 10);
        }
        s.food = spawnFood(nextSnake, s.walls);
        if (variant === 'portal' && !s.bonus && Math.random() < 0.35) {
          s.bonus = { ...spawnFood(nextSnake, s.walls), ttl: 35 };
        }
        playSound('score');
      } else if (s.bonus && nx === s.bonus.x && ny === s.bonus.y) {
        ate = true;
        s.score += 30;
        s.bonus = null;
        playSound('win');
      } else {
        nextSnake.pop();
      }

      if (s.bonus) {
        s.bonus.ttl -= 1;
        if (s.bonus.ttl <= 0) s.bonus = null;
      }

      s.snake = nextSnake;
      if (ate) setScore(s.score);
      draw();
    }, 115);

    draw();
    return () => clearInterval(tick);
  }, [variant, onScore]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <ArcadeFrame
        score={score}
        scoreLabel={game.scoreLabel}
        phase={phase}
        title={game.title}
        hint={game.summary}
        onStart={start}
      >
        <canvas ref={canvasRef} width={440} height={440} className="w-full max-w-[440px] aspect-square block" />
      </ArcadeFrame>
      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button
          type="button"
          onClick={() => setDir(0, -1)}
          aria-label="Move Up"
          className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center hover:bg-slate-100 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => setDir(-1, 0)}
          aria-label="Move Left"
          className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center hover:bg-slate-100 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setDir(0, 1)}
          aria-label="Move Down"
          className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center hover:bg-slate-100 cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setDir(1, 0)}
          aria-label="Move Right"
          className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center hover:bg-slate-100 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// 4: Brick Breaker
export const BreakoutGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const stateRef = useRef({
    paddleX: 220,
    ball: { x: 260, y: 310, vx: 3.4, vy: -3.6 },
    bricks: [] as { x: number; y: number; w: number; h: number; alive: boolean; color: string }[],
    score: 0,
    lives: 3,
    keys: { left: false, right: false },
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const makeBricks = () => {
    const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'];
    const list: { x: number; y: number; w: number; h: number; alive: boolean; color: string }[] = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 8; c++) {
        list.push({
          x: 20 + c * 60,
          y: 44 + r * 24,
          w: 54,
          h: 16,
          alive: true,
          color: colors[r],
        });
      }
    }
    return list;
  };

  const start = useCallback(() => {
    stateRef.current = {
      paddleX: 215,
      ball: { x: 260, y: 310, vx: 3.4, vy: -3.6 },
      bricks: makeBricks(),
      score: 0,
      lives: 3,
      keys: { left: false, right: false },
      phase: 'PLAYING',
    };
    setScore(0);
    setLives(3);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        if (s.keys.left) s.paddleX = Math.max(0, s.paddleX - 6);
        if (s.keys.right) s.paddleX = Math.min(canvas.width - 90, s.paddleX + 6);

        s.ball.x += s.ball.vx;
        s.ball.y += s.ball.vy;

        if (s.ball.x < 7 || s.ball.x > canvas.width - 7) {
          s.ball.vx *= -1;
          playSound('move');
        }
        if (s.ball.y < 7) {
          s.ball.vy *= -1;
          playSound('move');
        }

        // Paddle collision
        if (
          s.ball.y >= 348 &&
          s.ball.y <= 362 &&
          s.ball.x >= s.paddleX - 4 &&
          s.ball.x <= s.paddleX + 94 &&
          s.ball.vy > 0
        ) {
          const hitPos = (s.ball.x - (s.paddleX + 45)) / 45;
          s.ball.vx = hitPos * 5.2;
          s.ball.vy = -Math.abs(s.ball.vy);
          playSound('click');
        }

        // Bricks
        for (const b of s.bricks) {
          if (!b.alive) continue;
          if (
            s.ball.x > b.x - 5 &&
            s.ball.x < b.x + b.w + 5 &&
            s.ball.y > b.y - 5 &&
            s.ball.y < b.y + b.h + 5
          ) {
            b.alive = false;
            s.ball.vy *= -1;
            s.score += 20;
            setScore(s.score);
            playSound('score');
            break;
          }
        }

        if (s.bricks.every((b) => !b.alive)) {
          s.bricks = makeBricks();
          s.ball.vx *= 1.1;
          s.ball.vy *= 1.1;
          playSound('win');
        }

        if (s.ball.y > canvas.height + 10) {
          s.lives -= 1;
          setLives(s.lives);
          if (s.lives <= 0) {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          } else {
            s.ball = { x: s.paddleX + 45, y: 310, vx: 3.2, vy: -3.6 };
            playSound('hit');
          }
        }
      }

      // Draw bricks
      for (const b of s.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }

      // Paddle
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(s.paddleX, 354, 90, 12);

      // Ball
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, 7, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  const handleMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    stateRef.current.paddleX = Math.max(0, Math.min(canvas.width - 90, x - 45));
  };

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      lives={lives}
      phase={phase}
      title={game.title}
      hint="Move the paddle with your mouse or arrow keys to shatter every brick."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onMouseMove={(e) => handleMove(e.clientX)}
        onTouchMove={(e) => e.touches[0] && handleMove(e.touches[0].clientX)}
        className="w-full max-w-[520px] aspect-[4/3] block cursor-crosshair"
      />
    </ArcadeFrame>
  );
};

// 5-6: Pong (survival & duel)
export const PongGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isDuel = game.variant === 'duel';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [botScore, setBotScore] = useState(0);

  const stateRef = useRef({
    py: 150,
    by: 150,
    ball: { x: 260, y: 195, vx: 4.2, vy: 2.6 },
    pScore: 0,
    bScore: 0,
    keys: { up: false, down: false },
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const start = useCallback(() => {
    stateRef.current = {
      py: 155,
      by: 155,
      ball: { x: 260, y: 195, vx: isDuel ? -4.2 : 4.2, vy: 2.4 },
      pScore: 0,
      bScore: 0,
      keys: { up: false, down: false },
      phase: 'PLAYING',
    };
    setScore(0);
    setBotScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, [isDuel]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') stateRef.current.keys.up = true;
      if (e.key === 'ArrowDown' || e.key === 's') stateRef.current.keys.down = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') stateRef.current.keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's') stateRef.current.keys.down = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Center line
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);

      if (s.phase === 'PLAYING') {
        if (s.keys.up) s.py = Math.max(0, s.py - 6);
        if (s.keys.down) s.py = Math.min(canvas.height - 80, s.py + 6);

        if (isDuel) {
          const target = s.ball.y - 40;
          s.by += Math.sign(target - s.by) * Math.min(4.1, Math.abs(target - s.by));
          s.by = Math.max(0, Math.min(canvas.height - 80, s.by));
        }

        s.ball.x += s.ball.vx;
        s.ball.y += s.ball.vy;

        if (s.ball.y < 7 || s.ball.y > canvas.height - 7) {
          s.ball.vy *= -1;
          playSound('move');
        }

        // Left paddle
        if (s.ball.x <= 26 && s.ball.x >= 12 && s.ball.y >= s.py && s.ball.y <= s.py + 80 && s.ball.vx < 0) {
          s.ball.vx = Math.abs(s.ball.vx) * 1.04;
          s.ball.vy += (s.ball.y - (s.py + 40)) * 0.08;
          if (!isDuel) {
            s.pScore += 1;
            setScore(s.pScore);
            playSound('score');
          } else {
            playSound('click');
          }
        }

        // Right wall or right bot paddle
        if (!isDuel) {
          if (s.ball.x >= canvas.width - 10 && s.ball.vx > 0) {
            s.ball.vx = -Math.abs(s.ball.vx);
            playSound('move');
          }
        } else {
          if (
            s.ball.x >= canvas.width - 26 &&
            s.ball.x <= canvas.width - 12 &&
            s.ball.y >= s.by &&
            s.ball.y <= s.by + 80 &&
            s.ball.vx > 0
          ) {
            s.ball.vx = -Math.abs(s.ball.vx) * 1.03;
            s.ball.vy += (s.ball.y - (s.by + 40)) * 0.07;
            playSound('click');
          }
        }

        if (s.ball.x < -10) {
          if (!isDuel) {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.pScore);
          } else {
            s.bScore += 1;
            setBotScore(s.bScore);
            if (s.bScore >= 7) {
              s.phase = 'GAMEOVER';
              setPhase('GAMEOVER');
              playSound('lose');
              onScore(s.pScore);
            } else {
              s.ball = { x: 260, y: 195, vx: 4.2, vy: (Math.random() - 0.5) * 4 };
              playSound('hit');
            }
          }
        } else if (isDuel && s.ball.x > canvas.width + 10) {
          s.pScore += 1;
          setScore(s.pScore);
          if (s.pScore >= 7) {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('win');
            onScore(s.pScore);
          } else {
            s.ball = { x: 260, y: 195, vx: -4.2, vy: (Math.random() - 0.5) * 4 };
            playSound('score');
          }
        }
      }

      ctx.fillStyle = '#10B981';
      ctx.fillRect(14, s.py, 10, 80);

      if (isDuel) {
        ctx.fillStyle = '#F43F5E';
        ctx.fillRect(canvas.width - 24, s.by, 10, 80);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(String(s.pScore), 190, 36);
        ctx.fillText(String(s.bScore), 315, 36);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(canvas.width - 8, 0, 8, canvas.height);
      }

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, 7, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isDuel, onScore]);

  const handleMove = (clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    stateRef.current.py = Math.max(0, Math.min(canvas.height - 80, y - 40));
  };

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={isDuel ? `You (Bot ${botScore})` : game.scoreLabel}
      phase={phase}
      title={game.title}
      hint={game.summary}
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onMouseMove={(e) => handleMove(e.clientY)}
        onTouchMove={(e) => e.touches[0] && handleMove(e.touches[0].clientY)}
        className="w-full max-w-[520px] aspect-[4/3] block"
      />
    </ArcadeFrame>
  );
};

// 7-8: Flappy Glide & Jet Cavern
export const FlappyGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isTunnel = game.variant === 'tunnel';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    y: 180,
    vy: 0,
    holding: false,
    pipes: [] as { x: number; gapY: number; gapH: number; passed: boolean }[],
    score: 0,
    frame: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const start = useCallback(() => {
    stateRef.current = {
      y: 180,
      vy: 0,
      holding: false,
      pipes: [],
      score: 0,
      frame: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  const flap = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    if (!isTunnel) {
      s.vy = -5.6;
      playSound('move');
    } else {
      s.holding = true;
    }
  }, [isTunnel]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        flap();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        stateRef.current.holding = false;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [flap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = isTunnel ? '#111827' : '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        s.frame += 1;
        if (isTunnel) {
          s.vy += s.holding ? -0.45 : 0.35;
          s.vy = Math.max(-5, Math.min(5, s.vy));
          if (s.frame % 12 === 0) {
            s.score += 1;
            setScore(s.score);
          }
          if (s.frame % 48 === 0) {
            const gapH = Math.max(95, 140 - Math.floor(s.score / 5));
            const gapY = 50 + Math.random() * (canvas.height - gapH - 100);
            s.pipes.push({ x: canvas.width, gapY, gapH, passed: false });
          }
        } else {
          s.vy += 0.32;
          if (s.frame % 90 === 0) {
            const gapH = 112;
            const gapY = 48 + Math.random() * (canvas.height - gapH - 96);
            s.pipes.push({ x: canvas.width, gapY, gapH, passed: false });
          }
        }

        s.y += s.vy;

        for (const p of s.pipes) {
          p.x -= isTunnel ? 3.2 : 2.8;
          if (!isTunnel && !p.passed && p.x + 44 < 110) {
            p.passed = true;
            s.score += 1;
            setScore(s.score);
            playSound('score');
          }
          // Hit test
          if (110 + 12 > p.x && 110 - 12 < p.x + 44) {
            if (s.y - 12 < p.gapY || s.y + 12 > p.gapY + p.gapH) {
              s.phase = 'GAMEOVER';
              setPhase('GAMEOVER');
              playSound('lose');
              onScore(s.score);
            }
          }
        }
        s.pipes = s.pipes.filter((p) => p.x > -60);

        if (s.y < 12 || s.y > canvas.height - 12) {
          s.phase = 'GAMEOVER';
          setPhase('GAMEOVER');
          playSound('lose');
          onScore(s.score);
        }
      }

      // Draw pipes/pillars
      ctx.fillStyle = isTunnel ? '#475569' : '#10B981';
      for (const p of s.pipes) {
        ctx.fillRect(p.x, 0, 44, p.gapY);
        ctx.fillRect(p.x, p.gapY + p.gapH, 44, canvas.height - (p.gapY + p.gapH));
      }

      // Craft
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(110, s.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.arc(115, s.y - 3, 4, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isTunnel, onScore]);

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      phase={phase}
      title={game.title}
      hint={isTunnel ? 'Hold click or Spacebar to climb through cavern gaps.' : 'Click or tap Spacebar to glide cleanly between gates.'}
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={360}
        onMouseDown={flap}
        onMouseUp={() => (stateRef.current.holding = false)}
        onTouchStart={(e) => {
          e.preventDefault();
          flap();
        }}
        onTouchEnd={() => (stateRef.current.holding = false)}
        className="w-full max-w-[520px] aspect-[52/36] block cursor-pointer"
      />
    </ArcadeFrame>
  );
};

// 9: Asteroid Blaster
export const AsteroidsGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    ship: { x: 260, y: 195, vx: 0, vy: 0, angle: -Math.PI / 2 },
    bullets: [] as { x: number; y: number; vx: number; vy: number; ttl: number }[],
    rocks: [] as { x: number; y: number; vx: number; vy: number; r: number }[],
    keys: { left: false, right: false, up: false },
    cooldown: 0,
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const spawnWave = (count: number) => {
    const arr: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    for (let i = 0; i < count; i++) {
      const edge = Math.random() < 0.5;
      arr.push({
        x: edge ? 20 : Math.random() * 520,
        y: edge ? Math.random() * 390 : 20,
        vx: (Math.random() - 0.5) * 2.4,
        vy: (Math.random() - 0.5) * 2.4,
        r: 26,
      });
    }
    return arr;
  };

  const start = useCallback(() => {
    stateRef.current = {
      ship: { x: 260, y: 195, vx: 0, vy: 0, angle: -Math.PI / 2 },
      bullets: [],
      rocks: spawnWave(5),
      keys: { left: false, right: false, up: false },
      cooldown: 0,
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  const fire = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING' || s.cooldown > 0) return;
    s.bullets.push({
      x: s.ship.x + Math.cos(s.ship.angle) * 14,
      y: s.ship.y + Math.sin(s.ship.angle) * 14,
      vx: Math.cos(s.ship.angle) * 6.5,
      vy: Math.sin(s.ship.angle) * 6.5,
      ttl: 55,
    });
    s.cooldown = 10;
    playSound('shoot');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w') stateRef.current.keys.up = true;
      if (e.code === 'Space') {
        e.preventDefault();
        fire();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w') stateRef.current.keys.up = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [fire]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        if (s.cooldown > 0) s.cooldown -= 1;
        if (s.keys.left) s.ship.angle -= 0.08;
        if (s.keys.right) s.ship.angle += 0.08;
        if (s.keys.up) {
          s.ship.vx += Math.cos(s.ship.angle) * 0.16;
          s.ship.vy += Math.sin(s.ship.angle) * 0.16;
        }
        s.ship.vx *= 0.99;
        s.ship.vy *= 0.99;
        s.ship.x = (s.ship.x + s.ship.vx + canvas.width) % canvas.width;
        s.ship.y = (s.ship.y + s.ship.vy + canvas.height) % canvas.height;

        s.bullets.forEach((b) => {
          b.x = (b.x + b.vx + canvas.width) % canvas.width;
          b.y = (b.y + b.vy + canvas.height) % canvas.height;
          b.ttl -= 1;
        });
        s.bullets = s.bullets.filter((b) => b.ttl > 0);

        const nextRocks: typeof s.rocks = [];
        for (const r of s.rocks) {
          r.x = (r.x + r.vx + canvas.width) % canvas.width;
          r.y = (r.y + r.vy + canvas.height) % canvas.height;

          let hit = false;
          for (const b of s.bullets) {
            if (Math.hypot(b.x - r.x, b.y - r.y) < r.r) {
              b.ttl = 0;
              hit = true;
              s.score += r.r > 20 ? 25 : 50;
              setScore(s.score);
              playSound('score');
              if (r.r > 16) {
                nextRocks.push(
                  { x: r.x, y: r.y, vx: r.vx + 1.1, vy: r.vy - 0.8, r: 14 },
                  { x: r.x, y: r.y, vx: r.vx - 1.1, vy: r.vy + 0.8, r: 14 }
                );
              }
              break;
            }
          }
          if (!hit) {
            nextRocks.push(r);
            if (Math.hypot(s.ship.x - r.x, s.ship.y - r.y) < r.r + 10) {
              s.phase = 'GAMEOVER';
              setPhase('GAMEOVER');
              playSound('lose');
              onScore(s.score);
            }
          }
        }
        s.rocks = nextRocks.length ? nextRocks : spawnWave(6);
      }

      // Draw rocks
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      for (const r of s.rocks) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw bullets
      ctx.fillStyle = '#F59E0B';
      for (const b of s.bullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw ship
      ctx.save();
      ctx.translate(s.ship.x, s.ship.y);
      ctx.rotate(s.ship.angle);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <ArcadeFrame
        score={score}
        scoreLabel={game.scoreLabel}
        phase={phase}
        title={game.title}
        hint="Left/Right rotate, Up thrusts, Spacebar fires plasma."
        onStart={start}
      >
        <canvas ref={canvasRef} width={520} height={390} className="w-full max-w-[520px] aspect-[4/3] block" />
      </ArcadeFrame>
      <div className="flex items-center gap-2 sm:hidden">
        <button
          type="button"
          onTouchStart={() => (stateRef.current.keys.left = true)}
          onTouchEnd={() => (stateRef.current.keys.left = false)}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
        >
          Left
        </button>
        <button
          type="button"
          onTouchStart={() => (stateRef.current.keys.up = true)}
          onTouchEnd={() => (stateRef.current.keys.up = false)}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
        >
          Thrust
        </button>
        <button
          type="button"
          onTouchStart={() => (stateRef.current.keys.right = true)}
          onTouchEnd={() => (stateRef.current.keys.right = false)}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium"
        >
          Right
        </button>
        <button
          type="button"
          onClick={fire}
          className="px-4 py-2 bg-amber-500 text-slate-950 rounded-lg text-sm font-semibold"
        >
          Fire
        </button>
      </div>
    </div>
  );
};

// 10-11: Space Invaders & Starfighter Swarm
export const InvadersGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isSwarm = game.variant === 'swarm';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    px: 245,
    bullets: [] as { x: number; y: number }[],
    enemyBullets: [] as { x: number; y: number }[],
    enemies: [] as { x: number; y: number; alive: boolean; dive?: boolean }[],
    dir: 1,
    keys: { left: false, right: false },
    cooldown: 0,
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const makeEnemies = () => {
    const arr: { x: number; y: number; alive: boolean; dive?: boolean }[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        arr.push({ x: 55 + c * 52, y: 42 + r * 32, alive: true });
      }
    }
    return arr;
  };

  const start = useCallback(() => {
    stateRef.current = {
      px: 245,
      bullets: [],
      enemyBullets: [],
      enemies: makeEnemies(),
      dir: 1,
      keys: { left: false, right: false },
      cooldown: 0,
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  const shoot = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING' || s.cooldown > 0) return;
    s.bullets.push({ x: s.px + 18, y: 344 });
    s.cooldown = isSwarm ? 10 : 14;
    playSound('shoot');
  }, [isSwarm]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = true;
      if (e.code === 'Space') {
        e.preventDefault();
        shoot();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [shoot]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        if (s.cooldown > 0) s.cooldown -= 1;
        if (s.keys.left) s.px = Math.max(8, s.px - 5.5);
        if (s.keys.right) s.px = Math.min(canvas.width - 44, s.px + 5.5);

        s.bullets.forEach((b) => (b.y -= 7));
        s.bullets = s.bullets.filter((b) => b.y > -10);

        s.enemyBullets.forEach((b) => (b.y += isSwarm ? 4.4 : 3.5));
        s.enemyBullets = s.enemyBullets.filter((b) => b.y < canvas.height + 10);

        let hitEdge = false;
        const speed = isSwarm ? 1.55 : 1.15;
        for (const e of s.enemies) {
          if (!e.alive) continue;
          e.x += s.dir * speed;
          if (e.x < 16 || e.x > canvas.width - 40) hitEdge = true;
          if (Math.random() < (isSwarm ? 0.004 : 0.0022)) {
            s.enemyBullets.push({ x: e.x + 12, y: e.y + 18 });
          }
          if (e.y > 325) {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          }
        }
        if (hitEdge) {
          s.dir *= -1;
          s.enemies.forEach((e) => (e.y += 14));
        }

        for (const b of s.bullets) {
          for (const e of s.enemies) {
            if (!e.alive) continue;
            if (b.x > e.x && b.x < e.x + 28 && b.y > e.y && b.y < e.y + 20) {
              e.alive = false;
              b.y = -99;
              s.score += 30;
              setScore(s.score);
              playSound('score');
              break;
            }
          }
        }

        for (const eb of s.enemyBullets) {
          if (eb.x > s.px && eb.x < s.px + 36 && eb.y > 348 && eb.y < 368) {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          }
        }

        if (s.enemies.every((e) => !e.alive)) {
          s.enemies = makeEnemies();
          playSound('win');
        }
      }

      // Draw enemies
      for (const e of s.enemies) {
        if (!e.alive) continue;
        ctx.fillStyle = isSwarm ? '#F43F5E' : '#10B981';
        ctx.fillRect(e.x, e.y, 26, 16);
        ctx.fillStyle = '#090D16';
        ctx.fillRect(e.x + 5, e.y + 5, 4, 4);
        ctx.fillRect(e.x + 17, e.y + 5, 4, 4);
      }

      ctx.fillStyle = '#F59E0B';
      for (const b of s.bullets) ctx.fillRect(b.x - 2, b.y, 4, 10);

      ctx.fillStyle = '#FB7185';
      for (const eb of s.enemyBullets) ctx.fillRect(eb.x - 2, eb.y, 4, 10);

      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(s.px, 352, 36, 14);
      ctx.fillRect(s.px + 14, 344, 8, 8);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isSwarm, onScore]);

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      phase={phase}
      title={game.title}
      hint="Move left/right and press Spacebar (or click canvas) to fire."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onClick={shoot}
        className="w-full max-w-[520px] aspect-[4/3] block cursor-pointer"
      />
    </ArcadeFrame>
  );
};

// 12: Meteor Dodge
export const MeteorDodgeGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    px: 260,
    shield: false,
    meteors: [] as { x: number; y: number; vy: number; r: number; isShield?: boolean }[],
    frame: 0,
    score: 0,
    keys: { left: false, right: false },
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const start = useCallback(() => {
    stateRef.current = {
      px: 260,
      shield: false,
      meteors: [],
      frame: 0,
      score: 0,
      keys: { left: false, right: false },
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        s.frame += 1;
        if (s.keys.left) s.px = Math.max(18, s.px - 6);
        if (s.keys.right) s.px = Math.min(canvas.width - 18, s.px + 6);

        if (s.frame % 16 === 0) {
          s.score += 5;
          setScore(s.score);
          const isShield = Math.random() < 0.08;
          s.meteors.push({
            x: 20 + Math.random() * (canvas.width - 40),
            y: -20,
            vy: 3 + Math.min(5, s.score / 120) + Math.random() * 2,
            r: isShield ? 10 : 12 + Math.random() * 14,
            isShield,
          });
        }

        const alive: typeof s.meteors = [];
        for (const m of s.meteors) {
          m.y += m.vy;
          if (Math.hypot(m.x - s.px, m.y - 348) < m.r + 12) {
            if (m.isShield) {
              s.shield = true;
              playSound('win');
              continue;
            }
            if (s.shield) {
              s.shield = false;
              playSound('hit');
              continue;
            }
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          } else if (m.y < canvas.height + 30) {
            alive.push(m);
          }
        }
        s.meteors = alive;
      }

      for (const m of s.meteors) {
        ctx.fillStyle = m.isShield ? '#38BDF8' : '#EF4444';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.shield) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.px, 348, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(s.px, 334);
      ctx.lineTo(s.px - 14, 360);
      ctx.lineTo(s.px + 14, 360);
      ctx.closePath();
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  const move = (clientX: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    stateRef.current.px = Math.max(18, Math.min(c.width - 18, ((clientX - r.left) / r.width) * c.width));
  };

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      phase={phase}
      title={game.title}
      hint="Dodge falling red meteors and collect cyan shield orbs."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onMouseMove={(e) => move(e.clientX)}
        onTouchMove={(e) => e.touches[0] && move(e.touches[0].clientX)}
        className="w-full max-w-[520px] aspect-[4/3] block"
      />
    </ArcadeFrame>
  );
};

// 13: Desert Hurdler (Dino Runner)
export const RunnerGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    y: 260,
    vy: 0,
    ducking: false,
    obs: [] as { x: number; y: number; w: number; h: number }[],
    frame: 0,
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const start = useCallback(() => {
    stateRef.current = {
      y: 260,
      vy: 0,
      ducking: false,
      obs: [],
      frame: 0,
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  const jump = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    if (s.y >= 258) {
      s.vy = -10.5;
      playSound('move');
    }
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        jump();
      }
      if (e.key === 'ArrowDown') stateRef.current.ducking = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') stateRef.current.ducking = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [jump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Ground
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 294, canvas.width, 4);

      if (s.phase === 'PLAYING') {
        s.frame += 1;
        if (s.frame % 6 === 0) {
          s.score += 1;
          setScore(s.score);
        }
        s.vy += 0.56;
        s.y = Math.min(260, s.y + s.vy);

        if (s.frame % 68 === 0) {
          const flying = Math.random() < 0.3 && s.score > 40;
          s.obs.push({
            x: canvas.width + 10,
            y: flying ? 236 : 254,
            w: flying ? 32 : 20,
            h: flying ? 20 : 40,
          });
        }

        const speed = 5 + Math.min(4, s.score / 80);
        const ph = s.ducking ? 20 : 34;
        const py = s.ducking ? s.y + 14 : s.y;

        for (const o of s.obs) {
          o.x -= speed;
          if (64 + 24 > o.x && 64 < o.x + o.w && py + ph > o.y && py < o.y + o.h) {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          }
        }
        s.obs = s.obs.filter((o) => o.x > -40);
      }

      ctx.fillStyle = '#EF4444';
      for (const o of s.obs) {
        ctx.fillRect(o.x, o.y, o.w, o.h);
      }

      const ph = s.ducking ? 20 : 34;
      const py = s.ducking ? s.y + 14 : s.y;
      ctx.fillStyle = '#10B981';
      ctx.fillRect(64, py, 24, ph);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      phase={phase}
      title={game.title}
      hint="Press Space / Up or tap canvas to jump; hold Down to duck."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={340}
        onClick={jump}
        className="w-full max-w-[520px] aspect-[52/34] block cursor-pointer"
      />
    </ArcadeFrame>
  );
};

// 14: River Hopper (Frogger)
export const FroggerGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const CELL = 40;
  const COLS = 11;
  const ROWS = 10;

  const stateRef = useRef({
    frog: { x: 5, y: 9 },
    lanes: [] as { row: number; speed: number; type: 'car' | 'log'; items: number[]; len: number }[],
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const makeLanes = () => [
    { row: 1, speed: 0.04, type: 'log' as const, items: [1, 6], len: 3 },
    { row: 2, speed: -0.05, type: 'log' as const, items: [2, 7], len: 3 },
    { row: 3, speed: 0.035, type: 'log' as const, items: [0, 5, 9], len: 2 },
    { row: 5, speed: -0.055, type: 'car' as const, items: [1, 5, 9], len: 1.4 },
    { row: 6, speed: 0.06, type: 'car' as const, items: [2, 7], len: 1.8 },
    { row: 7, speed: -0.045, type: 'car' as const, items: [0, 4, 8], len: 1.4 },
    { row: 8, speed: 0.04, type: 'car' as const, items: [3, 8], len: 1.4 },
  ];

  const start = useCallback(() => {
    stateRef.current = {
      frog: { x: 5, y: 9 },
      lanes: makeLanes(),
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  const hop = useCallback((dx: number, dy: number) => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    const nx = Math.max(0, Math.min(COLS - 1, Math.round(s.frog.x + dx)));
    const ny = Math.max(0, Math.min(ROWS - 1, s.frog.y + dy));
    s.frog = { x: nx, y: ny };
    playSound('move');
    if (ny === 0) {
      s.score += 100;
      setScore(s.score);
      s.frog = { x: 5, y: 9 };
      playSound('win');
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        hop(0, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        hop(0, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        hop(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        hop(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      // Draw zones
      ctx.fillStyle = '#065F46';
      ctx.fillRect(0, 0, canvas.width, CELL); // Goal
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, CELL, canvas.width, CELL * 3); // River
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, CELL * 4, canvas.width, CELL); // Median
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, CELL * 5, canvas.width, CELL * 4); // Road
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, CELL * 9, canvas.width, CELL); // Start

      if (s.phase === 'PLAYING') {
        let onLog = false;
        for (const lane of s.lanes) {
          lane.items = lane.items.map((x) => {
            let nx = x + lane.speed;
            if (nx > COLS + 1) nx = -lane.len;
            if (nx < -lane.len - 1) nx = COLS;
            return nx;
          });

          if (s.frog.y === lane.row) {
            for (const x of lane.items) {
              const overlap = s.frog.x + 0.6 > x && s.frog.x + 0.4 < x + lane.len;
              if (lane.type === 'car' && overlap) {
                s.phase = 'GAMEOVER';
                setPhase('GAMEOVER');
                playSound('lose');
                onScore(s.score);
              }
              if (lane.type === 'log' && overlap) {
                onLog = true;
                s.frog.x += lane.speed;
              }
            }
          }
        }
        if (s.frog.y >= 1 && s.frog.y <= 3 && !onLog) {
          s.phase = 'GAMEOVER';
          setPhase('GAMEOVER');
          playSound('lose');
          onScore(s.score);
        }
        if (s.frog.x < -0.5 || s.frog.x > COLS - 0.5) {
          s.phase = 'GAMEOVER';
          setPhase('GAMEOVER');
          playSound('lose');
          onScore(s.score);
        }
      }

      for (const lane of s.lanes) {
        ctx.fillStyle = lane.type === 'log' ? '#B45309' : '#EF4444';
        for (const x of lane.items) {
          ctx.fillRect(x * CELL, lane.row * CELL + 6, lane.len * CELL, CELL - 12);
        }
      }

      ctx.fillStyle = '#34D399';
      ctx.beginPath();
      ctx.arc((s.frog.x + 0.5) * CELL, (s.frog.y + 0.5) * CELL, 13, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <ArcadeFrame
        score={score}
        scoreLabel={game.scoreLabel}
        phase={phase}
        title={game.title}
        hint="Cross the highway and ride logs across the river to the top bank."
        onStart={start}
      >
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="w-full max-w-[440px] aspect-[11/10] block" />
      </ArcadeFrame>
      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button type="button" onClick={() => hop(0, -1)} aria-label="Hop Up" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowUp className="w-4 h-4" /></button>
        <div />
        <button type="button" onClick={() => hop(-1, 0)} aria-label="Hop Left" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
        <button type="button" onClick={() => hop(0, 1)} aria-label="Hop Down" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowDown className="w-4 h-4" /></button>
        <button type="button" onClick={() => hop(1, 0)} aria-label="Hop Right" className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
};

// 15: Pellet Maze (Pac-Maze Dash)
const MAZE_TEMPLATE = [
  '###############',
  '#o.....#.....o#',
  '#.##.#.#.#.##.#',
  '#.............#',
  '#.##.#.###.#.##',
  '#....#..#..#..#',
  '####.##.#.##.##',
  '#.............#',
  '#.###.###.###.#',
  '#o...........o#',
  '###############',
];

export const PacMazeGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    px: 7,
    py: 7,
    dir: { x: 0, y: 0 },
    nextDir: { x: 0, y: 0 },
    dots: new Set<string>(),
    powers: new Set<string>(),
    frightened: 0,
    ghosts: [
      { x: 1, y: 1, dx: 1, dy: 0, color: '#EF4444' },
      { x: 13, y: 1, dx: -1, dy: 0, color: '#EC4899' },
      { x: 1, y: 9, dx: 0, dy: -1, color: '#38BDF8' },
    ],
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const resetDots = () => {
    const dots = new Set<string>();
    const powers = new Set<string>();
    MAZE_TEMPLATE.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === '.') dots.add(`${x},${y}`);
        if (ch === 'o') powers.add(`${x},${y}`);
      });
    });
    return { dots, powers };
  };

  const start = useCallback(() => {
    const { dots, powers } = resetDots();
    stateRef.current = {
      px: 7,
      py: 7,
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      dots,
      powers,
      frightened: 0,
      ghosts: [
        { x: 1, y: 1, dx: 1, dy: 0, color: '#EF4444' },
        { x: 13, y: 1, dx: -1, dy: 0, color: '#EC4899' },
        { x: 1, y: 9, dx: 0, dy: -1, color: '#38BDF8' },
      ],
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  const isWall = (x: number, y: number) => {
    if (y < 0 || y >= MAZE_TEMPLATE.length || x < 0 || x >= MAZE_TEMPLATE[0].length) return true;
    return MAZE_TEMPLATE[y][x] === '#';
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        stateRef.current.nextDir = { x: 0, y: -1 };
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        stateRef.current.nextDir = { x: 0, y: 1 };
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        stateRef.current.nextDir = { x: -1, y: 0 };
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        stateRef.current.nextDir = { x: 1, y: 0 };
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const CELL = 32;
    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      MAZE_TEMPLATE.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          if (ch === '#') {
            ctx.fillStyle = '#1E3A8A';
            ctx.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
          } else if (s.dots.has(`${x},${y}`)) {
            ctx.fillStyle = '#FDE68A';
            ctx.beginPath();
            ctx.arc((x + 0.5) * CELL, (y + 0.5) * CELL, 3, 0, Math.PI * 2);
            ctx.fill();
          } else if (s.powers.has(`${x},${y}`)) {
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc((x + 0.5) * CELL, (y + 0.5) * CELL, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      });

      // Player
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc((s.px + 0.5) * CELL, (s.py + 0.5) * CELL, 11, 0, Math.PI * 2);
      ctx.fill();

      // Ghosts
      for (const g of s.ghosts) {
        ctx.fillStyle = s.frightened > 0 ? '#60A5FA' : g.color;
        ctx.beginPath();
        ctx.arc((g.x + 0.5) * CELL, (g.y + 0.5) * CELL, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = setInterval(() => {
      const s = stateRef.current;
      if (s.phase !== 'PLAYING') {
        draw();
        return;
      }

      if (!isWall(s.px + s.nextDir.x, s.py + s.nextDir.y)) {
        s.dir = s.nextDir;
      }
      if (!isWall(s.px + s.dir.x, s.py + s.dir.y)) {
        s.px += s.dir.x;
        s.py += s.dir.y;
      }

      const key = `${s.px},${s.py}`;
      if (s.dots.delete(key)) {
        s.score += 10;
        setScore(s.score);
        playSound('move');
      }
      if (s.powers.delete(key)) {
        s.score += 50;
        s.frightened = 28;
        setScore(s.score);
        playSound('score');
      }

      if (s.frightened > 0) s.frightened -= 1;

      for (const g of s.ghosts) {
        const dirs = [
          { dx: 1, dy: 0 },
          { dx: -1, dy: 0 },
          { dx: 0, dy: 1 },
          { dx: 0, dy: -1 },
        ].filter((d) => !isWall(g.x + d.dx, g.y + d.dy));
        const forward = dirs.find((d) => d.dx === g.dx && d.dy === g.dy);
        const choice =
          forward && Math.random() < 0.72
            ? forward
            : dirs[Math.floor(Math.random() * dirs.length)] ?? { dx: 0, dy: 0 };
        g.dx = choice.dx;
        g.dy = choice.dy;
        g.x += g.dx;
        g.y += g.dy;

        if (g.x === s.px && g.y === s.py) {
          if (s.frightened > 0) {
            s.score += 100;
            setScore(s.score);
            g.x = 7;
            g.y = 1;
            playSound('win');
          } else {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          }
        }
      }

      if (s.dots.size === 0 && s.powers.size === 0) {
        const fresh = resetDots();
        s.dots = fresh.dots;
        s.powers = fresh.powers;
        s.score += 200;
        setScore(s.score);
        playSound('win');
      }

      draw();
    }, 170);

    draw();
    return () => clearInterval(tick);
  }, [onScore]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <ArcadeFrame
        score={score}
        scoreLabel={game.scoreLabel}
        phase={phase}
        title={game.title}
        hint="Collect all pellets; gold power orbs temporarily stun chasers."
        onStart={start}
      >
        <canvas ref={canvasRef} width={15 * 32} height={11 * 32} className="w-full max-w-[480px] aspect-[15/11] block" />
      </ArcadeFrame>
      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button type="button" onClick={() => (stateRef.current.nextDir = { x: 0, y: -1 })} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowUp className="w-4 h-4" /></button>
        <div />
        <button type="button" onClick={() => (stateRef.current.nextDir = { x: -1, y: 0 })} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
        <button type="button" onClick={() => (stateRef.current.nextDir = { x: 0, y: 1 })} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowDown className="w-4 h-4" /></button>
        <button type="button" onClick={() => (stateRef.current.nextDir = { x: 1, y: 0 })} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-center cursor-pointer"><ArrowRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
};

// 16: Whack-a-Mole
export const WhackAMoleGame: React.FC<GameProps> = ({ game, onScore }) => {
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [holes, setHoles] = useState<('empty' | 'mole' | 'golden' | 'bomb')[]>(Array(9).fill('empty'));
  const scoreRef = useRef(0);

  const start = useCallback(() => {
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(30);
    setHoles(Array(9).fill('empty'));
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const spawn = setInterval(() => {
      setHoles(() => {
        const next: ('empty' | 'mole' | 'golden' | 'bomb')[] = Array(9).fill('empty');
        const idx1 = Math.floor(Math.random() * 9);
        const r = Math.random();
        next[idx1] = r < 0.16 ? 'bomb' : r < 0.34 ? 'golden' : 'mole';
        if (Math.random() < 0.45) {
          const idx2 = (idx1 + 1 + Math.floor(Math.random() * 7)) % 9;
          next[idx2] = 'mole';
        }
        return next;
      });
    }, 700);

    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPhase('GAMEOVER');
          playSound('win');
          onScore(scoreRef.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      clearInterval(spawn);
      clearInterval(timer);
    };
  }, [phase, onScore]);

  const hitHole = (idx: number) => {
    if (phase !== 'PLAYING') return;
    const kind = holes[idx];
    if (kind === 'empty') return;
    if (kind === 'bomb') {
      scoreRef.current = Math.max(0, scoreRef.current - 25);
      playSound('hit');
    } else {
      scoreRef.current += kind === 'golden' ? 30 : 10;
      playSound('score');
    }
    setScore(scoreRef.current);
    setHoles((prev) => prev.map((h, i) => (i === idx ? 'empty' : h)));
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between text-sm">
        <span>
          Score: <strong className="font-mono tabular-nums text-slate-900">{score}</strong>
        </span>
        <span>
          Time: <strong className="font-mono tabular-nums text-amber-600">{timeLeft}s</strong>
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {holes.map((h, i) => (
          <button
            key={i}
            type="button"
            onClick={() => hitHole(i)}
            className={`h-24 rounded-xl border font-semibold text-sm transition-transform active:scale-95 cursor-pointer flex items-center justify-center ${
              h === 'empty'
                ? 'bg-slate-100 border-slate-200 text-slate-400'
                : h === 'mole'
                ? 'bg-emerald-600 border-emerald-700 text-white'
                : h === 'golden'
                ? 'bg-amber-400 border-amber-500 text-slate-950'
                : 'bg-rose-600 border-rose-700 text-white'
            }`}
          >
            {h === 'empty' ? '—' : h === 'mole' ? 'Mole +10' : h === 'golden' ? 'Gold +30' : 'Bomb -25'}
          </button>
        ))}
      </div>

      {phase !== 'PLAYING' && (
        <button
          type="button"
          onClick={start}
          className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {phase === 'READY' ? 'Start 30s Round' : `Play Again (Final: ${score})`}
        </button>
      )}
    </div>
  );
};

// 17: Fruit Slice (Blade Slicer)
export const FruitSliceGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const stateRef = useRef({
    items: [] as { x: number; y: number; vx: number; vy: number; r: number; color: string; isBomb: boolean }[],
    trail: [] as { x: number; y: number }[],
    dragging: false,
    frame: 0,
    score: 0,
    lives: 3,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const start = useCallback(() => {
    stateRef.current = {
      items: [],
      trail: [],
      dragging: false,
      frame: 0,
      score: 0,
      lives: 3,
      phase: 'PLAYING',
    };
    setScore(0);
    setLives(3);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = ['#EF4444', '#F59E0B', '#10B981', '#A855F7'];
    let raf = 0;

    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        s.frame += 1;
        if (s.frame % 42 === 0) {
          const isBomb = Math.random() < 0.2;
          s.items.push({
            x: 80 + Math.random() * 360,
            y: canvas.height + 20,
            vx: (Math.random() - 0.5) * 3.5,
            vy: -(9.5 + Math.random() * 2.5),
            r: isBomb ? 18 : 22,
            color: isBomb ? '#334155' : colors[Math.floor(Math.random() * colors.length)],
            isBomb,
          });
        }

        const next: typeof s.items = [];
        for (const it of s.items) {
          it.x += it.vx;
          it.y += it.vy;
          it.vy += 0.22;
          if (it.y > canvas.height + 35 && it.vy > 0) {
            if (!it.isBomb) {
              s.lives -= 1;
              setLives(s.lives);
              if (s.lives <= 0) {
                s.phase = 'GAMEOVER';
                setPhase('GAMEOVER');
                playSound('lose');
                onScore(s.score);
              }
            }
          } else {
            next.push(it);
          }
        }
        s.items = next;
      }

      for (const it of s.items) {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fill();
        if (it.isBomb) {
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      if (s.trail.length > 1) {
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.trail[0].x, s.trail[0].y);
        for (const p of s.trail) ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      if (s.trail.length > 0) s.trail.shift();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  const sliceAt = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * c.width;
    const y = ((clientY - r.top) / r.height) * c.height;
    s.trail.push({ x, y });
    if (s.trail.length > 8) s.trail.shift();

    const kept: typeof s.items = [];
    for (const it of s.items) {
      if (Math.hypot(it.x - x, it.y - y) < it.r + 8) {
        if (it.isBomb) {
          s.phase = 'GAMEOVER';
          setPhase('GAMEOVER');
          playSound('lose');
          onScore(s.score);
        } else {
          s.score += 15;
          setScore(s.score);
          playSound('score');
        }
      } else {
        kept.push(it);
      }
    }
    s.items = kept;
  };

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      lives={lives}
      phase={phase}
      title={game.title}
      hint="Swipe or drag across tossed fruit circles; avoid dark red-ringed bombs."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onMouseDown={(e) => {
          stateRef.current.dragging = true;
          sliceAt(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => stateRef.current.dragging && sliceAt(e.clientX, e.clientY)}
        onMouseUp={() => (stateRef.current.dragging = false)}
        onTouchMove={(e) => e.touches[0] && sliceAt(e.touches[0].clientX, e.touches[0].clientY)}
        className="w-full max-w-[520px] aspect-[4/3] block cursor-crosshair"
      />
    </ArcadeFrame>
  );
};

// 18: Balloon Blitz
export const BalloonBlitzGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);

  const stateRef = useRef({
    balloons: [] as { x: number; y: number; vy: number; r: number; color: string; pts: number }[],
    frame: 0,
    score: 0,
    lives: 5,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const start = useCallback(() => {
    stateRef.current = { balloons: [], frame: 0, score: 0, lives: 5, phase: 'PLAYING' };
    setScore(0);
    setLives(5);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B'];
    let raf = 0;

    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0B1324';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        s.frame += 1;
        if (s.frame % 36 === 0) {
          const fast = Math.random() < 0.25;
          s.balloons.push({
            x: 35 + Math.random() * (canvas.width - 70),
            y: canvas.height + 24,
            vy: fast ? 2.8 : 1.6 + Math.min(2, s.score / 200),
            r: fast ? 16 : 22,
            color: fast ? '#F59E0B' : palette[Math.floor(Math.random() * 3)],
            pts: fast ? 25 : 10,
          });
        }

        const next: typeof s.balloons = [];
        for (const b of s.balloons) {
          b.y -= b.vy;
          b.x += Math.sin(s.frame * 0.04 + b.r) * 0.5;
          if (b.y < -25) {
            s.lives -= 1;
            setLives(s.lives);
            if (s.lives <= 0) {
              s.phase = 'GAMEOVER';
              setPhase('GAMEOVER');
              playSound('lose');
              onScore(s.score);
            }
          } else {
            next.push(b);
          }
        }
        s.balloons = next;
      }

      for (const b of s.balloons) {
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + b.r);
        ctx.lineTo(b.x, b.y + b.r + 18);
        ctx.stroke();

        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  const popAt = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * c.width;
    const y = ((clientY - r.top) / r.height) * c.height;

    const idx = s.balloons.findIndex((b) => Math.hypot(b.x - x, b.y - y) <= b.r + 6);
    if (idx >= 0) {
      const hit = s.balloons[idx];
      s.balloons.splice(idx, 1);
      s.score += hit.pts;
      setScore(s.score);
      playSound('score');
    }
  };

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      lives={lives}
      phase={phase}
      title={game.title}
      hint="Click rising balloons before 5 escape past the top edge."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onMouseDown={(e) => popAt(e.clientX, e.clientY)}
        className="w-full max-w-[520px] aspect-[4/3] block cursor-crosshair"
      />
    </ArcadeFrame>
  );
};

// 19: Bullseye Range
export const TargetRangeGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);

  const stateRef = useRef({
    target: { x: 260, y: 195, r: 34 },
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const respawn = () => {
    stateRef.current.target = {
      x: 50 + Math.random() * 420,
      y: 50 + Math.random() * 290,
      r: 36,
    };
  };

  const start = useCallback(() => {
    stateRef.current = { target: { x: 260, y: 195, r: 36 }, score: 0, phase: 'PLAYING' };
    setScore(0);
    setTimeLeft(30);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stateRef.current.phase = 'GAMEOVER';
          setPhase('GAMEOVER');
          playSound('win');
          onScore(stateRef.current.score);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, onScore]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (s.phase === 'PLAYING') {
        s.target.r -= 0.16;
        if (s.target.r < 10) respawn();

        const t = s.target;
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.62, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const shootAt = (clientX: number, clientY: number) => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * c.width;
    const y = ((clientY - rect.top) / rect.height) * c.height;
    const d = Math.hypot(x - s.target.x, y - s.target.y);
    if (d <= s.target.r) {
      const bullseye = d <= s.target.r * 0.35;
      s.score += bullseye ? 30 : 15;
      setScore(s.score);
      playSound('score');
      respawn();
    } else {
      playSound('hit');
    }
  };

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={`${game.scoreLabel} (${timeLeft}s)`}
      phase={phase}
      title={game.title}
      hint="Hit the shrinking concentric targets before they vanish; center hits award 30 points."
      onStart={start}
    >
      <canvas
        ref={canvasRef}
        width={520}
        height={390}
        onMouseDown={(e) => shootAt(e.clientX, e.clientY)}
        className="w-full max-w-[520px] aspect-[4/3] block cursor-crosshair"
      />
    </ArcadeFrame>
  );
};

// 20: Chopper Rescue
export const CopterRescueGame: React.FC<GameProps> = ({ game, onScore }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'GAMEOVER'>('READY');
  const [score, setScore] = useState(0);

  const stateRef = useRef({
    x: 80,
    y: 120,
    vx: 0,
    vy: 0,
    padX: 380,
    padY: 320,
    keys: { up: false, left: false, right: false },
    score: 0,
    phase: 'READY' as 'READY' | 'PLAYING' | 'GAMEOVER',
  });

  const nextPad = () => {
    stateRef.current.x = 70;
    stateRef.current.y = 80;
    stateRef.current.vx = 0;
    stateRef.current.vy = 0;
    stateRef.current.padX = 240 + Math.random() * 200;
    stateRef.current.padY = 230 + Math.random() * 110;
  };

  const start = useCallback(() => {
    stateRef.current = {
      x: 80,
      y: 80,
      vx: 0,
      vy: 0,
      padX: 380,
      padY: 310,
      keys: { up: false, left: false, right: false },
      score: 0,
      phase: 'PLAYING',
    };
    setScore(0);
    setPhase('PLAYING');
    playSound('click');
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.code === 'Space') {
        e.preventDefault();
        stateRef.current.keys.up = true;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.code === 'Space') stateRef.current.keys.up = false;
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.keys.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0B1324';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Mountain ridge obstacle
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(0, 390);
      ctx.lineTo(150, 290);
      ctx.lineTo(220, 210);
      ctx.lineTo(310, 340);
      ctx.lineTo(520, 360);
      ctx.lineTo(520, 390);
      ctx.closePath();
      ctx.fill();

      // Helipad
      ctx.fillStyle = '#10B981';
      ctx.fillRect(s.padX, s.padY, 64, 10);

      if (s.phase === 'PLAYING') {
        s.vy += 0.11; // gravity
        if (s.keys.up) s.vy -= 0.24;
        if (s.keys.left) s.vx -= 0.12;
        if (s.keys.right) s.vx += 0.12;
        s.vx *= 0.985;
        s.x += s.vx;
        s.y += s.vy;

        // Check pad landing
        if (
          s.x > s.padX &&
          s.x < s.padX + 64 &&
          s.y + 10 >= s.padY &&
          s.y + 10 <= s.padY + 14 &&
          s.vy >= 0
        ) {
          if (Math.abs(s.vy) < 2.6 && Math.abs(s.vx) < 2.2) {
            s.score += 1;
            setScore(s.score);
            playSound('win');
            nextPad();
          } else {
            s.phase = 'GAMEOVER';
            setPhase('GAMEOVER');
            playSound('lose');
            onScore(s.score);
          }
        }

        // Crash check
        if (s.x < 10 || s.x > canvas.width - 10 || s.y < 10 || s.y > 350) {
          s.phase = 'GAMEOVER';
          setPhase('GAMEOVER');
          playSound('lose');
          onScore(s.score);
        }
      }

      // Chopper
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(s.x - 14, s.y - 8, 28, 14);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(s.x - 20, s.y - 12, 40, 3);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onScore]);

  return (
    <ArcadeFrame
      score={score}
      scoreLabel={game.scoreLabel}
      phase={phase}
      title={game.title}
      hint="Use Up/Space for lift and Left/Right to steer gently onto the green helipad."
      onStart={start}
    >
      <canvas ref={canvasRef} width={520} height={390} className="w-full max-w-[520px] aspect-[4/3] block" />
    </ArcadeFrame>
  );
};
