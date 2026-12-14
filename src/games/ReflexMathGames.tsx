import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameProps } from './types';
import { playSound } from '../utils/sound';

// 89-90: Memory Pairs 4x4 & 6x6
const SYMBOLS = ['▲', '●', '■', '◆', '★', '✦', '✚', '❖', '☀', '☾', '☂', '⚓', '⚑', '⚙', '♫', '⚡', '❄', '♣'];

export const MemoryMatchGame: React.FC<GameProps> = ({ game, onScore }) => {
  const size = game.variant === '6x6' ? 6 : 4;
  const pairs = (size * size) / 2;

  const [cards, setCards] = useState<{ sym: string; flipped: boolean; matched: boolean }[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [turns, setTurns] = useState(0);
  const [won, setWon] = useState(false);

  const init = useCallback(() => {
    const deck = SYMBOLS.slice(0, pairs).flatMap((sym) => [
      { sym, flipped: false, matched: false },
      { sym, flipped: false, matched: false },
    ]);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    setCards(deck);
    setOpen([]);
    setTurns(0);
    setWon(false);
  }, [pairs]);

  useEffect(() => {
    init();
  }, [init]);

  const tap = (idx: number) => {
    if (won || open.length >= 2 || cards[idx].flipped || cards[idx].matched) return;
    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextOpen = [...open, idx];
    setCards(nextCards);
    setOpen(nextOpen);
    playSound('flip');

    if (nextOpen.length === 2) {
      const nextTurns = turns + 1;
      setTurns(nextTurns);
      const [a, b] = nextOpen;
      if (nextCards[a].sym === nextCards[b].sym) {
        const matchedCards = nextCards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c
        );
        setCards(matchedCards);
        setOpen([]);
        playSound('score');
        if (matchedCards.every((c) => c.matched)) {
          setWon(true);
          onScore(nextTurns, true);
          playSound('win');
        }
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c))
          );
          setOpen([]);
        }, 600);
      }
    }
  };

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      <div className="w-full flex justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Turns: <strong className="font-mono tabular-nums">{turns}</strong></span>
        <button type="button" onClick={init} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Shuffle</button>
      </div>
      <div
        className="w-full grid gap-2"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {cards.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            className={`aspect-square rounded-xl border text-2xl font-bold flex items-center justify-center cursor-pointer transition-colors ${
              c.matched
                ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                : c.flipped
                ? 'bg-white border-slate-900 text-slate-900'
                : 'bg-slate-900 border-slate-900 text-transparent hover:bg-slate-800'
            }`}
          >
            {c.flipped || c.matched ? c.sym : '?'}
          </button>
        ))}
      </div>
      {won && <p className="text-sm font-semibold text-emerald-700">All pairs matched in {turns} turns!</p>}
    </div>
  );
};

// 91: Chime Sequence (Simon)
export const SimonGame: React.FC<GameProps> = ({ onScore }) => {
  const [seq, setSeq] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [locked, setLocked] = useState(true);
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState('Click Start to hear and repeat the sequence.');

  const playSequence = useCallback((list: number[]) => {
    setLocked(true);
    list.forEach((pad, i) => {
      setTimeout(() => {
        setLit(pad);
        playSound(`tone${pad + 1}` as 'tone1' | 'tone2' | 'tone3' | 'tone4');
        setTimeout(() => setLit(null), 320);
      }, i * 520 + 250);
    });
    setTimeout(() => {
      setLocked(false);
      setStatus('Your turn!');
    }, list.length * 520 + 350);
  }, []);

  const start = () => {
    const first = [Math.floor(Math.random() * 4)];
    setSeq(first);
    setStep(0);
    setRound(1);
    setStatus('Watch closely...');
    playSequence(first);
  };

  const press = (pad: number) => {
    if (locked) return;
    setLit(pad);
    playSound(`tone${pad + 1}` as 'tone1' | 'tone2' | 'tone3' | 'tone4');
    setTimeout(() => setLit(null), 200);

    if (pad !== seq[step]) {
      setLocked(true);
      setStatus(`Wrong pad! Reached Round ${round}.`);
      playSound('lose');
      return;
    }

    if (step + 1 === seq.length) {
      onScore(round);
      const nextRound = round + 1;
      const nextSeq = [...seq, Math.floor(Math.random() * 4)];
      setRound(nextRound);
      setSeq(nextSeq);
      setStep(0);
      setStatus(`Great! Round ${nextRound}...`);
      playSequence(nextSeq);
    } else {
      setStep((s) => s + 1);
    }
  };

  const pads = [
    { bg: 'bg-emerald-600', active: 'bg-emerald-300' },
    { bg: 'bg-rose-600', active: 'bg-rose-300' },
    { bg: 'bg-amber-500', active: 'bg-amber-200' },
    { bg: 'bg-sky-600', active: 'bg-sky-300' },
  ];

  return (
    <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Round: <strong className="font-mono">{round}</strong></span>
        <button type="button" onClick={start} className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium cursor-pointer">
          {round === 0 ? 'Start' : 'Restart'}
        </button>
      </div>
      <p className="text-sm text-slate-600">{status}</p>
      <div className="grid grid-cols-2 gap-3 w-full">
        {pads.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => press(i)}
            className={`h-28 rounded-2xl transition-colors cursor-pointer ${lit === i ? p.active : p.bg}`}
          />
        ))}
      </div>
    </div>
  );
};

// 92: Chimp Number Flash
export const ChimpTestGame: React.FC<GameProps> = ({ onScore }) => {
  const [level, setLevel] = useState(4);
  const [cells, setCells] = useState<(number | null)[]>([]);
  const [hidden, setHidden] = useState(false);
  const [nextNum, setNextNum] = useState(1);
  const [status, setStatus] = useState('Click 1, then recall the hidden numbers in order.');

  const setup = useCallback((count: number) => {
    const arr: (number | null)[] = Array(20).fill(null);
    const idxs = Array.from({ length: 20 }, (_, i) => i).sort(() => Math.random() - 0.5);
    for (let n = 1; n <= count; n++) arr[idxs[n - 1]] = n;
    setCells(arr);
    setHidden(false);
    setNextNum(1);
  }, []);

  useEffect(() => {
    setup(level);
  }, [level, setup]);

  const tap = (idx: number) => {
    const val = cells[idx];
    if (val === null) return;
    if (val === 1) setHidden(true);

    if (val === nextNum) {
      playSound('click');
      const next = cells.map((c, i) => (i === idx ? null : c));
      setCells(next);
      if (val === level) {
        onScore(level);
        const nl = Math.min(12, level + 1);
        setLevel(nl);
        setStatus(`Cleared ${level}! Advancing to ${nl} tiles.`);
        playSound('win');
      } else {
        setNextNum(val + 1);
      }
    } else {
      playSound('lose');
      setStatus(`Missed! Expected ${nextNum}. Restarting at 4.`);
      setLevel(4);
      setup(4);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex justify-between text-sm">
        <span>Numbers: <strong className="font-mono">{level}</strong></span>
        <button type="button" onClick={() => setup(level)} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reshuffle</button>
      </div>
      <p className="text-xs text-slate-600">{status}</p>
      <div className="grid grid-cols-5 gap-2 bg-slate-900 p-3 rounded-2xl">
        {cells.map((v, i) => (
          <button
            key={i}
            type="button"
            disabled={v === null}
            onClick={() => tap(i)}
            className={`aspect-square rounded-xl font-mono font-bold text-xl flex items-center justify-center cursor-pointer ${
              v === null
                ? 'bg-transparent cursor-default'
                : hidden
                ? 'bg-white text-transparent'
                : 'bg-white text-slate-900'
            }`}
          >
            {v ?? ''}
          </button>
        ))}
      </div>
    </div>
  );
};

// 93: Matrix Pattern Recall
export const VisualPatternGame: React.FC<GameProps> = ({ onScore }) => {
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState<Set<number>>(new Set());
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [showing, setShowing] = useState(true);
  const size = level >= 4 ? 5 : 4;

  const startRound = useCallback((lvl: number) => {
    const s = lvl >= 4 ? 5 : 4;
    const count = Math.min(s * s - 2, 3 + lvl);
    const idxs = Array.from({ length: s * s }, (_, i) => i).sort(() => Math.random() - 0.5);
    setTarget(new Set(idxs.slice(0, count)));
    setPicked(new Set());
    setShowing(true);
    setTimeout(() => setShowing(false), 1100);
  }, []);

  useEffect(() => {
    startRound(level);
  }, [level, startRound]);

  const tap = (idx: number) => {
    if (showing || picked.has(idx)) return;
    if (!target.has(idx)) {
      playSound('lose');
      setLevel(1);
      startRound(1);
      return;
    }
    const next = new Set(picked);
    next.add(idx);
    setPicked(next);
    playSound('score');
    if (next.size === target.size) {
      onScore(level);
      playSound('win');
      setTimeout(() => setLevel((l) => l + 1), 450);
    }
  };

  return (
    <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex justify-between text-sm">
        <span>Level: <strong className="font-mono">{level}</strong></span>
        <span>{showing ? 'Memorize...' : `Tap ${target.size - picked.size} more`}</span>
      </div>
      <div className="grid gap-2 bg-slate-900 p-3 rounded-2xl" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {Array.from({ length: size * size }, (_, i) => {
          const lit = (showing && target.has(i)) || picked.has(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              className={`aspect-square rounded-xl cursor-pointer transition-colors ${lit ? 'bg-amber-400' : 'bg-slate-800 hover:bg-slate-700'}`}
            />
          );
        })}
      </div>
    </div>
  );
};

// 94: Millisecond Reflex
export const ReactionTimeGame: React.FC<GameProps> = ({ onScore }) => {
  const [stage, setStage] = useState<'IDLE' | 'WAIT' | 'GO' | 'RESULT'>('IDLE');
  const [times, setTimes] = useState<number[]>([]);
  const [msg, setMsg] = useState('Click panel to start a 5-round reflex test.');
  const startTs = useRef(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const trigger = () => {
    if (stage === 'IDLE' || stage === 'RESULT') {
      if (times.length >= 5) setTimes([]);
      setStage('WAIT');
      setMsg('Wait for Green...');
      const delay = 1200 + Math.random() * 2400;
      timer.current = window.setTimeout(() => {
        startTs.current = performance.now();
        setStage('GO');
        setMsg('CLICK NOW!');
        playSound('click');
      }, delay);
    } else if (stage === 'WAIT') {
      if (timer.current) clearTimeout(timer.current);
      setStage('IDLE');
      setMsg('Too soon! Click to retry.');
      playSound('hit');
    } else if (stage === 'GO') {
      const ms = Math.round(performance.now() - startTs.current);
      const next = [...times, ms];
      setTimes(next);
      setStage('RESULT');
      playSound('score');
      if (next.length >= 5) {
        const avg = Math.round(next.reduce((a, b) => a + b, 0) / next.length);
        onScore(avg, true);
        setMsg(`5-Round Avg: ${avg} ms! Click to run again.`);
      } else {
        setMsg(`${ms} ms! (${next.length}/5) — Click for next round.`);
      }
    }
  };

  return (
    <div className="w-full max-w-md flex flex-col gap-4">
      <button
        type="button"
        onClick={trigger}
        className={`w-full h-64 rounded-2xl text-white font-display font-bold text-2xl p-6 cursor-pointer transition-colors ${
          stage === 'GO' ? 'bg-emerald-600' : stage === 'WAIT' ? 'bg-rose-600' : 'bg-slate-900'
        }`}
      >
        {msg}
      </button>
      {times.length > 0 && (
        <div className="flex justify-center gap-3 text-xs font-mono text-slate-600">
          {times.map((t, i) => (
            <span key={i}>{t}ms</span>
          ))}
        </div>
      )}
    </div>
  );
};

// 95-96: Math Blitz (+ / - and × / ÷)
export const MathBlitzGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isMulDiv = game.variant === 'muldiv';
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'DONE'>('READY');
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [prob, setProb] = useState({ q: '', ans: 0, choices: [0, 0, 0, 0] });
  const scoreRef = useRef(0);

  const makeProblem = useCallback(() => {
    let a = 0;
    let b = 0;
    let ans = 0;
    let q = '';
    if (isMulDiv) {
      if (Math.random() < 0.5) {
        a = 3 + Math.floor(Math.random() * 11);
        b = 3 + Math.floor(Math.random() * 11);
        ans = a * b;
        q = `${a} × ${b}`;
      } else {
        b = 2 + Math.floor(Math.random() * 11);
        ans = 2 + Math.floor(Math.random() * 12);
        a = b * ans;
        q = `${a} ÷ ${b}`;
      }
    } else {
      a = 10 + Math.floor(Math.random() * 65);
      b = 5 + Math.floor(Math.random() * 45);
      if (Math.random() < 0.5) {
        ans = a + b;
        q = `${a} + ${b}`;
      } else {
        if (b > a) [a, b] = [b, a];
        ans = a - b;
        q = `${a} − ${b}`;
      }
    }
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const delta = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1);
      if (ans + delta >= 0) opts.add(ans + delta);
    }
    setProb({ q, ans, choices: [...opts].sort(() => Math.random() - 0.5) });
  }, [isMulDiv]);

  const start = () => {
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(45);
    makeProblem();
    setPhase('PLAYING');
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) {
          setPhase('DONE');
          onScore(scoreRef.current);
          playSound('win');
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [onScore, phase]);

  const answer = (val: number) => {
    if (phase !== 'PLAYING') return;
    if (val === prob.ans) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      playSound('score');
    } else {
      playSound('hit');
    }
    makeProblem();
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex justify-between text-sm">
        <span>Solved: <strong className="font-mono">{score}</strong></span>
        <span>Time: <strong className="font-mono text-amber-600">{timeLeft}s</strong></span>
      </div>
      {phase === 'PLAYING' ? (
        <>
          <div className="py-6 bg-slate-900 text-white rounded-xl text-center font-mono text-4xl font-bold">
            {prob.q}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {prob.choices.map((c) => (
              <button key={c} type="button" onClick={() => answer(c)} className="py-4 bg-slate-50 hover:bg-slate-900 hover:text-white border border-slate-200 rounded-xl font-mono text-xl font-bold cursor-pointer">
                {c}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-6">
          <p className="text-lg font-semibold mb-4">{phase === 'DONE' ? `Solved ${score} equations in 45s!` : '45-second mental sprint.'}</p>
          <button type="button" onClick={start} className="px-6 py-3 bg-slate-900 text-white rounded-xl font-medium cursor-pointer">
            {phase === 'DONE' ? 'Play Again' : 'Start Sprint'}
          </button>
        </div>
      )}
    </div>
  );
};

// 97: Make 24
const PUZZLES_24 = [
  [3, 3, 8, 8],
  [1, 3, 4, 6],
  [2, 3, 5, 12],
  [4, 4, 7, 7],
  [1, 5, 5, 5],
  [2, 6, 8, 8],
  [3, 4, 6, 8],
  [1, 2, 3, 4],
];

export const Point24Game: React.FC<GameProps> = ({ onScore }) => {
  const [idx, setIdx] = useState(0);
  const [nums, setNums] = useState<number[]>(PUZZLES_24[0]);
  const [selIdx, setSelIdx] = useState<number | null>(null);
  const [op, setOp] = useState<'+' | '-' | '*' | '/' | null>(null);
  const [solved, setSolved] = useState(0);

  const load = (i: number) => {
    setIdx(i);
    setNums([...PUZZLES_24[i % PUZZLES_24.length]]);
    setSelIdx(null);
    setOp(null);
  };

  const clickNum = (i: number) => {
    if (selIdx === null || op === null) {
      setSelIdx(i);
      return;
    }
    if (selIdx === i) return;
    const a = nums[selIdx];
    const b = nums[i];
    let res = 0;
    if (op === '+') res = a + b;
    if (op === '-') res = a - b;
    if (op === '*') res = a * b;
    if (op === '/') {
      if (b === 0) return;
      res = a / b;
    }
    const next = nums.filter((_, k) => k !== selIdx && k !== i);
    next.push(Math.round(res * 1000) / 1000);
    setNums(next);
    setSelIdx(null);
    setOp(null);
    playSound('click');

    if (next.length === 1 && Math.abs(next[0] - 24) < 0.001) {
      const ns = solved + 1;
      setSolved(ns);
      onScore(ns);
      playSound('win');
      setTimeout(() => load(idx + 1), 650);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Solved: <strong className="font-mono">{solved}</strong></span>
        <button type="button" onClick={() => load(idx)} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">Reset Hand</button>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {nums.map((n, i) => (
          <button
            key={i}
            type="button"
            onClick={() => clickNum(i)}
            className={`w-16 h-16 rounded-2xl border-2 font-mono font-bold text-2xl cursor-pointer ${
              selIdx === i ? 'bg-amber-400 border-amber-600 text-slate-950' : 'bg-slate-900 border-slate-900 text-white'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {(['+', '-', '*', '/'] as const).map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => selIdx !== null && setOp(o)}
            className={`w-12 h-12 rounded-xl border font-mono font-bold text-lg cursor-pointer ${
              op === o ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-900'
            }`}
          >
            {o === '*' ? '×' : o === '/' ? '÷' : o}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => load(idx + 1)} className="text-xs text-slate-500 underline cursor-pointer">Skip Puzzle</button>
    </div>
  );
};

// 98: Binary Decoder
export const BinaryDecoderGame: React.FC<GameProps> = ({ onScore }) => {
  const [target, setTarget] = useState(21);
  const [bits, setBits] = useState([0, 0, 0, 0, 0, 0]);
  const [score, setScore] = useState(0);

  const nextTarget = useCallback(() => {
    setTarget(1 + Math.floor(Math.random() * 62));
    setBits([0, 0, 0, 0, 0, 0]);
  }, []);

  useEffect(() => {
    nextTarget();
  }, [nextTarget]);

  const currentVal = bits.reduce((acc, b, i) => acc + b * Math.pow(2, 5 - i), 0);

  const toggle = (i: number) => {
    const next = bits.map((b, idx) => (idx === i ? (b ? 0 : 1) : b));
    setBits(next);
    playSound('click');
    const val = next.reduce((acc, b, idx) => acc + b * Math.pow(2, 5 - idx), 0);
    if (val === target) {
      const ns = score + 20;
      setScore(ns);
      onScore(ns);
      playSound('win');
      setTimeout(nextTarget, 450);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Score: <strong className="font-mono">{score}</strong></span>
        <span>Current: <strong className="font-mono">{currentVal}</strong></span>
      </div>
      <div className="text-center">
        <div className="text-xs text-slate-500">Match Decimal Target</div>
        <div className="text-5xl font-mono font-bold text-slate-900">{target}</div>
      </div>
      <div className="grid grid-cols-6 gap-2 w-full">
        {bits.map((b, i) => (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            className={`py-4 rounded-xl border font-mono flex flex-col items-center cursor-pointer ${
              b ? 'bg-slate-900 border-slate-900 text-amber-400' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <strong className="text-xl">{b}</strong>
            <span className="text-[10px]">{Math.pow(2, 5 - i)}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// 99: Stroop Color Trap
const STROOP_COLORS = [
  { name: 'RED', hex: '#DC2626' },
  { name: 'BLUE', hex: '#2563EB' },
  { name: 'GREEN', hex: '#16A34A' },
  { name: 'AMBER', hex: '#D97706' },
];

export const StroopTrapGame: React.FC<GameProps> = ({ onScore }) => {
  const [wordIdx, setWordIdx] = useState(0);
  const [inkIdx, setInkIdx] = useState(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'DONE'>('READY');
  const scoreRef = useRef(0);

  const nextPrompt = () => {
    const w = Math.floor(Math.random() * 4);
    let ink = Math.floor(Math.random() * 4);
    if (ink === w) ink = (w + 1) % 4;
    setWordIdx(w);
    setInkIdx(ink);
  };

  const start = () => {
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(30);
    nextPrompt();
    setPhase('PLAYING');
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) {
          setPhase('DONE');
          onScore(scoreRef.current);
          playSound('win');
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [onScore, phase]);

  const pick = (idx: number) => {
    if (phase !== 'PLAYING') return;
    if (idx === inkIdx) {
      scoreRef.current += 10;
      setScore(scoreRef.current);
      playSound('score');
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 5);
      setScore(scoreRef.current);
      playSound('hit');
    }
    nextPrompt();
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex justify-between text-sm">
        <span>Score: <strong className="font-mono">{score}</strong></span>
        <span>Time: <strong className="font-mono text-amber-600">{timeLeft}s</strong></span>
      </div>
      {phase === 'PLAYING' ? (
        <>
          <div className="py-8 bg-slate-50 border border-slate-200 rounded-2xl text-center font-display font-bold text-5xl" style={{ color: STROOP_COLORS[inkIdx].hex }}>
            {STROOP_COLORS[wordIdx].name}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {STROOP_COLORS.map((c, i) => (
              <button key={c.name} type="button" onClick={() => pick(i)} className="py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-sm cursor-pointer">
                {c.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-6">
          <p className="text-base font-medium text-slate-700 mb-4">
            {phase === 'DONE' ? `Final Score: ${score}` : 'Select the INK color, ignore the word text!'}
          </p>
          <button type="button" onClick={start} className="px-6 py-3 bg-slate-900 text-white rounded-xl font-semibold cursor-pointer">
            {phase === 'DONE' ? 'Play Again' : 'Start 30s Test'}
          </button>
        </div>
      )}
    </div>
  );
};

// 100: Centurion Aim Grid Finale
export const AimGridGame: React.FC<GameProps> = ({ onScore }) => {
  const [targets, setTargets] = useState<number[]>([2, 11, 19]);
  const [hits, setHits] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'DONE'>('READY');
  const hitsRef = useRef(0);

  const start = () => {
    hitsRef.current = 0;
    setHits(0);
    setTimeLeft(30);
    setTargets([2, 11, 19]);
    setPhase('PLAYING');
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) {
          setPhase('DONE');
          onScore(hitsRef.current);
          playSound('win');
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [onScore, phase]);

  const tap = (idx: number) => {
    if (phase !== 'PLAYING' || !targets.includes(idx)) return;
    hitsRef.current += 1;
    setHits(hitsRef.current);
    playSound('score');
    const available = Array.from({ length: 25 }, (_, i) => i).filter((i) => !targets.includes(i));
    const replacement = available[Math.floor(Math.random() * available.length)];
    setTargets((prev) => prev.map((t) => (t === idx ? replacement : t)));
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex justify-between text-sm">
        <span>Hits: <strong className="font-mono">{hits}</strong></span>
        <span>Time: <strong className="font-mono text-amber-600">{timeLeft}s</strong></span>
      </div>
      <div className="grid grid-cols-5 gap-2 bg-slate-900 p-3 rounded-2xl relative">
        {Array.from({ length: 25 }, (_, i) => {
          const active = targets.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              className={`aspect-square rounded-xl cursor-pointer transition-colors ${
                active ? 'bg-amber-400 hover:bg-amber-300' : 'bg-slate-800'
              }`}
            />
          );
        })}
        {phase !== 'PLAYING' && (
          <div className="absolute inset-0 bg-slate-950/80 rounded-2xl flex flex-col items-center justify-center text-white p-4 text-center">
            <h3 className="text-xl font-bold font-display mb-1">
              {phase === 'READY' ? 'Game #100 Finale' : 'Time Up'}
            </h3>
            <p className="text-sm text-slate-300 mb-4">
              {phase === 'READY' ? 'Tap three active amber tiles continuously for 30s.' : `Total Precision Hits: ${hits}`}
            </p>
            <button type="button" onClick={start} className="px-5 py-2.5 bg-amber-400 text-slate-950 font-semibold rounded-lg cursor-pointer">
              {phase === 'READY' ? 'Start Finale' : 'Play Again'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
