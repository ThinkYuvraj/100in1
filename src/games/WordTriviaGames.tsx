import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Volume2 } from 'lucide-react';
import { GameProps } from './types';
import { playSound, playTone } from '../utils/sound';

// 75-76: Lexicon 5 & 6 (Wordle)
const WORDS_5 = [
  'CRANE', 'SLATE', 'BRAVE', 'STONE', 'GLIDE', 'SPARK', 'FLAME', 'CROWN', 'WATER', 'EARTH',
  'LIGHT', 'SMART', 'BOARD', 'CHESS', 'DRIFT', 'FORGE', 'GRAIN', 'HEART', 'INDEX', 'JOLLY',
  'KNIFE', 'LEMON', 'MANGO', 'NORTH', 'OCEAN', 'PLANT', 'QUEST', 'RIVER', 'SOLAR', 'TRAIN',
  'URBAN', 'VIVID', 'WHALE', 'YOUTH', 'ZEBRA', 'AMBER', 'BLAZE', 'CLOUD', 'DELTA', 'EMBER',
];

const WORDS_6 = [
  'PLANET', 'SILVER', 'BRIDGE', 'CASTLE', 'FOREST', 'GARDEN', 'HARBOR', 'ISLAND', 'JUNGLE', 'KNIGHT',
  'LANTERN', 'MARKET', 'NATURE', 'ORACLE', 'PALACE', 'QUARTZ', 'ROCKET', 'SIGNAL', 'TEMPLE', 'VALLEY',
  'ANCHOR', 'BEACON', 'CIPHER', 'DESERT', 'ENGINE', 'FALCON', 'GLACIER', 'HORIZON', 'MATRIX', 'PYTHON',
].filter((w) => w.length === 6);

export const WordleGame: React.FC<GameProps> = ({ game, onScore }) => {
  const len = game.variant === '6' ? 6 : 5;
  const bank = len === 6 ? WORDS_6 : WORDS_5;

  const [target, setTarget] = useState('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [streak, setStreak] = useState(0);
  const [status, setStatus] = useState<'PLAYING' | 'WON' | 'LOST'>('PLAYING');

  const newRound = useCallback(() => {
    setTarget(bank[Math.floor(Math.random() * bank.length)]);
    setGuesses([]);
    setCurrent('');
    setStatus('PLAYING');
  }, [bank]);

  useEffect(() => {
    newRound();
  }, [newRound]);

  const submit = useCallback(() => {
    if (status !== 'PLAYING' || current.length !== len) return;
    const nextGuesses = [...guesses, current];
    setGuesses(nextGuesses);
    setCurrent('');

    if (current === target) {
      setStatus('WON');
      const ns = streak + 1;
      setStreak(ns);
      onScore(ns);
      playSound('win');
    } else if (nextGuesses.length >= 6) {
      setStatus('LOST');
      setStreak(0);
      playSound('lose');
    } else {
      playSound('move');
    }
  }, [current, guesses, len, onScore, status, streak, target]);

  const typeKey = useCallback(
    (k: string) => {
      if (status !== 'PLAYING') return;
      if (k === 'ENTER') {
        submit();
      } else if (k === 'BACK') {
        setCurrent((c) => c.slice(0, -1));
      } else if (/^[A-Z]$/.test(k) && current.length < len) {
        setCurrent((c) => c + k);
        playSound('click');
      }
    },
    [current.length, len, status, submit]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') typeKey('ENTER');
      else if (e.key === 'Backspace') typeKey('BACK');
      else if (/^[a-zA-Z]$/.test(e.key)) typeKey(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [typeKey]);

  const evalGuess = (guess: string) => {
    const res = Array(len).fill('absent') as ('correct' | 'present' | 'absent')[];
    const tArr = [...target];
    [...guess].forEach((ch, i) => {
      if (tArr[i] === ch) {
        res[i] = 'correct';
        tArr[i] = '_';
      }
    });
    [...guess].forEach((ch, i) => {
      if (res[i] !== 'correct') {
        const idx = tArr.indexOf(ch);
        if (idx >= 0) {
          res[i] = 'present';
          tArr[idx] = '_';
        }
      }
    });
    return res;
  };

  const rows = Array.from({ length: 6 }, (_, i) => {
    if (i < guesses.length) return { word: guesses[i], states: evalGuess(guesses[i]) };
    if (i === guesses.length) return { word: current.padEnd(len, ' '), states: null };
    return { word: ' '.repeat(len), states: null };
  });

  const kbRows = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
  ];

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
        <span>Streak: <strong className="font-mono tabular-nums">{streak}</strong></span>
        <button type="button" onClick={newRound} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Word</button>
      </div>

      <div className="flex flex-col gap-1.5">
        {rows.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1.5">
            {[...row.word].map((ch, cIdx) => {
              const st = row.states?.[cIdx];
              return (
                <div
                  key={cIdx}
                  className={`w-12 h-12 rounded-lg border-2 font-display font-bold text-xl flex items-center justify-center ${
                    st === 'correct'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : st === 'present'
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : st === 'absent'
                      ? 'bg-slate-600 border-slate-600 text-white'
                      : ch.trim()
                      ? 'bg-white border-slate-400 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  {ch.trim()}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {status !== 'PLAYING' && (
        <div className="flex items-center gap-3 bg-white border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium">
          <span>{status === 'WON' ? 'Solved!' : `Word was ${target}`}</span>
          <button type="button" onClick={newRound} className="px-3 py-1 bg-slate-900 text-white rounded-lg text-xs cursor-pointer">
            Next Word
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5 w-full">
        {kbRows.map((row, i) => (
          <div key={i} className="flex justify-center gap-1">
            {row.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => typeKey(k)}
                className="px-2.5 py-3 min-w-[2rem] bg-slate-200 hover:bg-slate-300 text-slate-900 rounded-md text-xs font-bold cursor-pointer"
              >
                {k === 'BACK' ? 'Del' : k}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

// 77: Hangman Classic
const HANGMAN_BANK = [
  { word: 'TELESCOPE', cat: 'Astronomy' },
  { word: 'LABYRINTH', cat: 'Mythology' },
  { word: 'ORCHESTRA', cat: 'Music' },
  { word: 'PENDULUM', cat: 'Physics' },
  { word: 'CARAVAN', cat: 'Travel' },
  { word: 'COMPASS', cat: 'Navigation' },
  { word: 'PYRAMID', cat: 'Architecture' },
  { word: 'CHRONICLE', cat: 'History' },
  { word: 'MOLECULE', cat: 'Chemistry' },
  { word: 'VOLCANO', cat: 'Geography' },
];

export const HangmanGame: React.FC<GameProps> = ({ onScore }) => {
  const [entry, setEntry] = useState(HANGMAN_BANK[0]);
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [streak, setStreak] = useState(0);

  const newWord = useCallback(() => {
    setEntry(HANGMAN_BANK[Math.floor(Math.random() * HANGMAN_BANK.length)]);
    setGuessed(new Set());
  }, []);

  useEffect(() => {
    newWord();
  }, [newWord]);

  const wrong = [...guessed].filter((ch) => !entry.word.includes(ch)).length;
  const won = [...entry.word].every((ch) => guessed.has(ch));
  const lost = wrong >= 6;

  const pick = useCallback(
    (ch: string) => {
      if (won || lost || guessed.has(ch)) return;
      const next = new Set(guessed);
      next.add(ch);
      setGuessed(next);
      if (entry.word.includes(ch)) {
        playSound('score');
        if ([...entry.word].every((l) => next.has(l))) {
          const ns = streak + 1;
          setStreak(ns);
          onScore(ns);
          playSound('win');
        }
      } else {
        playSound('hit');
        if ([...next].filter((l) => !entry.word.includes(l)).length >= 6) {
          setStreak(0);
          playSound('lose');
        }
      }
    },
    [entry.word, guessed, lost, onScore, streak, won]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[a-zA-Z]$/.test(e.key)) pick(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pick]);

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex items-center justify-between text-sm">
        <span>Category: <strong>{entry.cat}</strong></span>
        <span>Streak: <strong className="font-mono tabular-nums">{streak}</strong></span>
      </div>

      <svg viewBox="0 0 160 120" className="w-44 h-32 stroke-slate-800" fill="none" strokeWidth="3">
        <line x1="20" y1="110" x2="110" y2="110" />
        <line x1="45" y1="110" x2="45" y2="15" />
        <line x1="45" y1="15" x2="105" y2="15" />
        <line x1="105" y1="15" x2="105" y2="30" />
        {wrong >= 1 && <circle cx="105" cy="40" r="10" />}
        {wrong >= 2 && <line x1="105" y1="50" x2="105" y2="78" />}
        {wrong >= 3 && <line x1="105" y1="58" x2="88" y2="70" />}
        {wrong >= 4 && <line x1="105" y1="58" x2="122" y2="70" />}
        {wrong >= 5 && <line x1="105" y1="78" x2="90" y2="98" />}
        {wrong >= 6 && <line x1="105" y1="78" x2="120" y2="98" />}
      </svg>

      <div className="flex flex-wrap justify-center gap-2">
        {[...entry.word].map((ch, i) => (
          <div key={i} className="w-9 h-11 border-b-2 border-slate-800 flex items-center justify-center font-display font-bold text-2xl">
            {guessed.has(ch) || lost ? ch : ''}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => (
          <button
            key={ch}
            type="button"
            disabled={guessed.has(ch) || won || lost}
            onClick={() => pick(ch)}
            className={`w-9 h-9 rounded-lg text-xs font-bold cursor-pointer ${
              guessed.has(ch)
                ? entry.word.includes(ch)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-400'
                : 'bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-900'
            }`}
          >
            {ch}
          </button>
        ))}
      </div>

      {(won || lost) && (
        <button type="button" onClick={newWord} className="px-5 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium cursor-pointer">
          {won ? 'Next Word' : `Try Another (${entry.word})`}
        </button>
      )}
    </div>
  );
};

// 78: Word Scramble
const SCRAMBLE_BANK = [
  { word: 'HORIZON', hint: 'Where earth meets sky' },
  { word: 'CIPHER', hint: 'Secret coding method' },
  { word: 'MARBLE', hint: 'Polished metamorphic stone' },
  { word: 'GLACIER', hint: 'Slow river of ancient ice' },
  { word: 'LANTERN', hint: 'Portable sheltered lamp' },
  { word: 'HARMONY', hint: 'Pleasing musical agreement' },
  { word: 'TRIUMPH', hint: 'Great decisive victory' },
  { word: 'CABINET', hint: 'Storage case or arcade frame' },
];

export const WordScrambleGame: React.FC<GameProps> = ({ onScore }) => {
  const [item, setItem] = useState(SCRAMBLE_BANK[0]);
  const [scrambled, setScrambled] = useState('');
  const [input, setInput] = useState('');
  const [solved, setSolved] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const nextWord = useCallback(() => {
    const pick = SCRAMBLE_BANK[Math.floor(Math.random() * SCRAMBLE_BANK.length)];
    const arr = [...pick.word];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setItem(pick);
    setScrambled(arr.join(''));
    setInput('');
    setShowHint(false);
  }, []);

  useEffect(() => {
    nextWord();
  }, [nextWord]);

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().toUpperCase() === item.word) {
      const ns = solved + 1;
      setSolved(ns);
      onScore(ns);
      playSound('win');
      nextWord();
    } else {
      playSound('hit');
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex items-center justify-between text-sm">
        <span>Solved: <strong className="font-mono tabular-nums">{solved}</strong></span>
        <button type="button" onClick={() => setShowHint(true)} className="text-xs text-amber-700 font-medium cursor-pointer">
          Show Hint
        </button>
      </div>

      <div className="flex gap-2 flex-wrap justify-center">
        {[...scrambled].map((ch, i) => (
          <div key={i} className="w-11 h-12 rounded-xl bg-amber-100 border border-amber-300 font-display font-bold text-xl flex items-center justify-center text-amber-950">
            {ch}
          </div>
        ))}
      </div>

      {showHint && <p className="text-sm text-slate-600">Clue: {item.hint}</p>}

      <form onSubmit={check} className="w-full flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type unscrambled word..."
          className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
        />
        <button type="submit" className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium cursor-pointer">
          Submit
        </button>
      </form>
    </div>
  );
};

// 79-80: Word Search (Senior Accessible 10x10 w/ 4-Tier Hints & Science 12x12)
interface PlacedWord {
  word: string;
  cells: [number, number][];
  orientation: 'Horizontal' | 'Vertical' | 'Diagonal';
}

const SENIOR_LISTS = [
  ['GARDEN', 'COFFEE', 'SUNSET', 'BRIDGE', 'RIVER', 'BOOK'],
  ['MUSIC', 'CANDLE', 'HARBOR', 'AUTUMN', 'BREAD', 'STONE'],
];

const SCIENCE_LISTS = [
  ['GALAXY', 'PROTON', 'ORBIT', 'PRISM', 'COMET', 'NEBULA', 'SOLAR'],
  ['QUARTZ', 'CARBON', 'LASER', 'PHOTON', 'MAGNET', 'PULSE', 'ATOM'],
];

function generateWordSearch(size: number, words: string[]) {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: PlacedWord[] = [];
  const dirs: { dr: number; dc: number; name: 'Horizontal' | 'Vertical' | 'Diagonal' }[] = [
    { dr: 0, dc: 1, name: 'Horizontal' },
    { dr: 1, dc: 0, name: 'Vertical' },
    { dr: 1, dc: 1, name: 'Diagonal' },
  ];

  for (const w of words) {
    for (let attempt = 0; attempt < 150; attempt++) {
      const dir = dirs[Math.floor(Math.random() * dirs.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      const rEnd = r0 + dir.dr * (w.length - 1);
      const cEnd = c0 + dir.dc * (w.length - 1);
      if (rEnd < 0 || rEnd >= size || cEnd < 0 || cEnd >= size) continue;

      let ok = true;
      const cells: [number, number][] = [];
      for (let i = 0; i < w.length; i++) {
        const r = r0 + dir.dr * i;
        const c = c0 + dir.dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== w[i]) {
          ok = false;
          break;
        }
        cells.push([r, c]);
      }
      if (!ok) continue;

      cells.forEach(([r, c], i) => {
        grid[r][c] = w[i];
      });
      placed.push({ word: w, cells, orientation: dir.name });
      break;
    }
  }

  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) grid[r][c] = alpha[Math.floor(Math.random() * alpha.length)];
    }
  }

  return { grid, placed };
}

export const WordSearchGame: React.FC<GameProps> = ({ game, onScore }) => {
  const isScience = game.variant === 'science';
  const size = isScience ? 12 : 10;
  const lists = isScience ? SCIENCE_LISTS : SENIOR_LISTS;

  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [grid, setGrid] = useState<string[][]>([]);
  const [placed, setPlaced] = useState<PlacedWord[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [startCell, setStartCell] = useState<[number, number] | null>(null);
  const [hintTier, setHintTier] = useState(0);
  const [hintTarget, setHintTarget] = useState<PlacedWord | null>(null);
  const [puzzlesSolved, setPuzzlesSolved] = useState(0);

  const load = useCallback(
    (idx: number) => {
      const { grid: g, placed: p } = generateWordSearch(size, lists[idx % lists.length]);
      setGrid(g);
      setPlaced(p);
      setFoundWords([]);
      setStartCell(null);
      setHintTier(0);
      setHintTarget(null);
    },
    [lists, size]
  );

  useEffect(() => {
    load(puzzleIdx);
  }, [load, puzzleIdx]);

  const foundCellSet = useMemo(() => {
    const s = new Set<string>();
    placed.forEach((p) => {
      if (foundWords.includes(p.word)) {
        p.cells.forEach(([r, c]) => s.add(`${r},${c}`));
      }
    });
    return s;
  }, [foundWords, placed]);

  const tapCell = (r: number, c: number) => {
    if (!startCell) {
      setStartCell([r, c]);
      playSound('click');
      return;
    }
    const [sr, sc] = startCell;
    setStartCell(null);
    if (sr === r && sc === c) return;

    const match = placed.find((p) => {
      if (foundWords.includes(p.word)) return false;
      const first = p.cells[0];
      const last = p.cells[p.cells.length - 1];
      return (
        (first[0] === sr && first[1] === sc && last[0] === r && last[1] === c) ||
        (first[0] === r && first[1] === c && last[0] === sr && last[1] === sc)
      );
    });

    if (match) {
      const next = [...foundWords, match.word];
      setFoundWords(next);
      setHintTier(0);
      setHintTarget(null);
      playSound('score');
      if (next.length === placed.length) {
        const solved = puzzlesSolved + 1;
        setPuzzlesSolved(solved);
        onScore(solved);
        playSound('win');
      }
    } else {
      playSound('hit');
    }
  };

  // 4-Tier Senior Accessibility Hint System
  const triggerHint = () => {
    const remaining = placed.filter((p) => !foundWords.includes(p.word));
    if (!remaining.length) return;
    const target = hintTarget && !foundWords.includes(hintTarget.word) ? hintTarget : remaining[0];
    setHintTarget(target);
    setHintTier((t) => Math.min(4, t + 1));
    playSound('click');
  };

  const hintMessage = useMemo(() => {
    if (!hintTarget || hintTier === 0) return null;
    const [r0, c0] = hintTarget.cells[0];
    if (hintTier === 1) return `Hint 1/4: Look for "${hintTarget.word}" starting with "${hintTarget.word[0]}".`;
    if (hintTier === 2) return `Hint 2/4: "${hintTarget.word}" runs ${hintTarget.orientation}.`;
    if (hintTier === 3) return `Hint 3/4: "${hintTarget.word}" starts in Column ${c0 + 1} (${hintTarget.orientation}).`;
    return `Hint 4/4: First letter of "${hintTarget.word}" is highlighted at Row ${r0 + 1}, Column ${c0 + 1}.`;
  }, [hintTarget, hintTier]);

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-4">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm">
        <span>Found: <strong className="font-mono tabular-nums">{foundWords.length} / {placed.length}</strong></span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerHint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Hint ({hintTier}/4)</span>
          </button>
          <button
            type="button"
            onClick={() => setPuzzleIdx((i) => i + 1)}
            className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium cursor-pointer"
          >
            New Grid
          </button>
        </div>
      </div>

      {hintMessage && (
        <div className="w-full bg-amber-50 border border-amber-200 text-amber-950 px-4 py-2.5 rounded-xl text-sm font-medium">
          {hintMessage}
        </div>
      )}

      <div className="bg-slate-50 border border-slate-300 rounded-2xl p-3 overflow-x-auto max-w-full">
        <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {grid.map((row, r) =>
            row.map((ch, c) => {
              const isFound = foundCellSet.has(`${r},${c}`);
              const isStart = startCell?.[0] === r && startCell?.[1] === c;
              const isHintHighlight =
                hintTier >= 4 &&
                hintTarget?.cells[0][0] === r &&
                hintTarget?.cells[0][1] === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => tapCell(r, c)}
                  className={`${
                    isScience ? 'w-9 h-9 text-base' : 'w-11 h-11 text-xl'
                  } rounded-lg font-sans font-bold flex items-center justify-center cursor-pointer transition-colors border ${
                    isStart
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : isHintHighlight
                      ? 'bg-amber-400 border-amber-500 text-slate-950'
                      : isFound
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                      : 'bg-white border-slate-200 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {ch}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3 text-sm">
        {placed.map((p) => {
          const done = foundWords.includes(p.word);
          return (
            <span
              key={p.word}
              className={`font-mono font-semibold ${done ? 'line-through text-emerald-700' : 'text-slate-800'}`}
            >
              {p.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// 81: Typewriter 60s (Typing Sprint)
const TYPING_PROMPTS = [
  'The quick brown fox jumps over the lazy dog while crisp autumn leaves drift quietly across the stone courtyard.',
  'Precision and steady rhythm beat frantic speed when typing long technical specifications under tight deadlines.',
  'Every great puzzle relies on clear rules, tactile feedback, and patient deduction from the very first move.',
];

export const TypingSprintGame: React.FC<GameProps> = ({ onScore }) => {
  const [promptIdx, setPromptIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [finished, setFinished] = useState(false);
  const typedRef = useRef('');

  const target = TYPING_PROMPTS[promptIdx % TYPING_PROMPTS.length];

  const reset = () => {
    setPromptIdx((i) => i + 1);
    setTyped('');
    typedRef.current = '';
    setStarted(false);
    setTimeLeft(60);
    setFinished(false);
  };

  useEffect(() => {
    if (!started || finished) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          const words = typedRef.current.trim().split(/\s+/).filter(Boolean).length;
          onScore(words);
          playSound('win');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [finished, onScore, started]);

  const handleChange = (val: string) => {
    if (finished) return;
    if (!started) setStarted(true);
    setTyped(val);
    typedRef.current = val;
    if (val === target) {
      setFinished(true);
      const elapsed = Math.max(1, 60 - timeLeft);
      const wpm = Math.round((val.split(/\s+/).length / elapsed) * 60);
      onScore(wpm);
      playSound('win');
    }
  };

  const elapsed = Math.max(1, 60 - timeLeft);
  const correctChars = [...typed].filter((ch, i) => ch === target[i]).length;
  const wpm = started ? Math.round((correctChars / 5 / elapsed) * 60) : 0;
  const accuracy = typed.length ? Math.round((correctChars / typed.length) * 100) : 100;

  return (
    <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <span>WPM: <strong className="font-mono tabular-nums">{wpm}</strong></span>
        <span>Accuracy: <strong className="font-mono tabular-nums">{accuracy}%</strong></span>
        <span>Time: <strong className="font-mono tabular-nums">{timeLeft}s</strong></span>
      </div>

      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-base leading-relaxed">
        {[...target].map((ch, i) => {
          const t = typed[i];
          const cls = t === undefined ? 'text-slate-400' : t === ch ? 'text-emerald-700' : 'bg-rose-100 text-rose-700';
          return (
            <span key={i} className={cls}>
              {ch}
            </span>
          );
        })}
      </div>

      <textarea
        value={typed}
        onChange={(e) => handleChange(e.target.value)}
        rows={3}
        placeholder="Start typing the passage above..."
        className="w-full p-3 border border-slate-300 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
      />

      <button type="button" onClick={reset} className="self-end px-4 py-2 bg-slate-900 text-white rounded-lg text-sm cursor-pointer">
        New Passage
      </button>
    </div>
  );
};

// 82: Morse Telegraph Trainer
const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
};

export const MorseTrainerGame: React.FC<GameProps> = ({ onScore }) => {
  const letters = Object.keys(MORSE_MAP);
  const [target, setTarget] = useState('A');
  const [choices, setChoices] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');

  const playCode = (code: string) => {
    let delay = 0;
    for (const sym of code) {
      const dur = sym === '.' ? 0.08 : 0.22;
      setTimeout(() => playTone(680, dur, 'sine', 0.08), delay);
      delay += sym === '.' ? 140 : 280;
    }
  };

  const nextRound = useCallback(() => {
    const pick = letters[Math.floor(Math.random() * letters.length)];
    const opts = new Set([pick]);
    while (opts.size < 4) opts.add(letters[Math.floor(Math.random() * letters.length)]);
    setTarget(pick);
    setChoices([...opts].sort());
    setFeedback('');
    playCode(MORSE_MAP[pick]);
  }, []);

  useEffect(() => {
    nextRound();
  }, [nextRound]);

  const guess = (ch: string) => {
    if (ch === target) {
      const ns = score + 10;
      setScore(ns);
      onScore(ns);
      setFeedback('Correct!');
      playSound('win');
      setTimeout(nextRound, 600);
    } else {
      setFeedback(`Incorrect — ${MORSE_MAP[target]} is ${target}`);
      playSound('lose');
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex items-center justify-between text-sm">
        <span>Score: <strong className="font-mono tabular-nums">{score}</strong></span>
        <button
          type="button"
          onClick={() => playCode(MORSE_MAP[target])}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-medium cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" /> Replay Tone
        </button>
      </div>

      <div className="w-full py-6 bg-slate-900 text-amber-400 rounded-xl font-mono text-4xl tracking-[0.35em] text-center">
        {MORSE_MAP[target]}
      </div>

      <div className="grid grid-cols-2 gap-3 w-full">
        {choices.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => guess(ch)}
            className="py-3 bg-slate-50 hover:bg-slate-900 hover:text-white border border-slate-200 rounded-xl font-display font-bold text-xl cursor-pointer transition-colors"
          >
            {ch}
          </button>
        ))}
      </div>

      {feedback && <p className="text-sm font-medium text-slate-700">{feedback}</p>}
    </div>
  );
};

// 83: Seven-Tile Anagrams
const ANAGRAM_SETS = [
  { rack: 'PLANETS', valid: ['PLANET', 'PLANTS', 'PLATES', 'STEAL', 'SLATE', 'PLATE', 'PLANT', 'PLANE', 'TALES', 'LEAST', 'PANTS', 'PASTE', 'TAPE', 'LATE', 'SALE', 'EAST', 'PLAN', 'PANT', 'STEP', 'NEST', 'TENS', 'PEST', 'NET', 'SET', 'TAP', 'PAN', 'PEN', 'ATE', 'TEA', 'EAT'] },
  { rack: 'GARDENS', valid: ['GARDEN', 'DANGER', 'RANGED', 'GRAND', 'RANGE', 'ANGER', 'GRADE', 'SNARE', 'READS', 'DARES', 'DEARS', 'NEARS', 'RAGES', 'SAND', 'GEAR', 'NEAR', 'DEAR', 'DARE', 'READ', 'RAGE', 'AGED', 'SAGE', 'EAR', 'ERA', 'RED', 'AND', 'ARE', 'RAN'] },
  { rack: 'MASTER', valid: ['STREAM', 'TAMERS', 'SMART', 'STEAM', 'TEAMS', 'MEATS', 'TAMER', 'TERMS', 'RATES', 'STARE', 'TEAM', 'MEAT', 'MATE', 'RATE', 'STAR', 'TRAM', 'TERM', 'EAST', 'REST', 'SEAT', 'ARM', 'ART', 'EAR', 'EAT', 'ERA', 'MAT', 'MET', 'RAT', 'SAT', 'SET', 'TAR', 'TEA'] },
];

export const AnagramHuntGame: React.FC<GameProps> = ({ onScore }) => {
  const [setIdx, setSetIdx] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');

  const cur = ANAGRAM_SETS[setIdx % ANAGRAM_SETS.length];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = input.trim().toUpperCase();
    setInput('');
    if (found.includes(w)) {
      setMsg('Already found');
      return;
    }
    if (cur.valid.includes(w)) {
      const next = [...found, w];
      setFound(next);
      const pts = next.reduce((acc, s) => acc + s.length * 10, 0);
      onScore(pts);
      setMsg(`+${w.length * 10} pts`);
      playSound('score');
    } else {
      setMsg('Not in word bank');
      playSound('hit');
    }
  };

  const score = found.reduce((acc, s) => acc + s.length * 10, 0);

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <span>Score: <strong className="font-mono tabular-nums">{score}</strong></span>
        <span>Words: <strong className="font-mono tabular-nums">{found.length} / {cur.valid.length}</strong></span>
        <button
          type="button"
          onClick={() => {
            setSetIdx((i) => i + 1);
            setFound([]);
            setMsg('');
          }}
          className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer"
        >
          Next Rack
        </button>
      </div>

      <div className="flex justify-center gap-1.5">
        {[...cur.rack].map((ch, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setInput((p) => p + ch)}
            className="w-10 h-11 rounded-lg bg-amber-100 border border-amber-300 font-display font-bold text-lg text-amber-950 cursor-pointer hover:bg-amber-200"
          >
            {ch}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Form 3+ letter words..."
          className="flex-1 px-3 py-2 border border-slate-300 rounded-xl uppercase font-mono text-sm"
        />
        <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium cursor-pointer">
          Add
        </button>
      </form>

      {msg && <p className="text-xs text-slate-600">{msg}</p>}

      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-2 border-t border-slate-100">
        {found.map((w) => (
          <span key={w} className="text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
            {w}
          </span>
        ))}
      </div>
    </div>
  );
};

// 84-86: Trivia (World Capitals, Science & Cosmos, History & Inventions)
interface TriviaQ {
  q: string;
  options: string[];
  answer: number;
}

const TRIVIA_BANKS: Record<string, TriviaQ[]> = {
  capitals: [
    { q: 'What is the capital city of Australia?', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 2 },
    { q: 'Which city is the capital of Canada?', options: ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], answer: 1 },
    { q: 'What is the capital of Japan?', options: ['Kyoto', 'Osaka', 'Tokyo', 'Yokohama'], answer: 2 },
    { q: 'Which city serves as the capital of Brazil?', options: ['Rio de Janeiro', 'São Paulo', 'Brasília', 'Salvador'], answer: 2 },
    { q: 'What is the capital of Egypt?', options: ['Alexandria', 'Cairo', 'Luxor', 'Giza'], answer: 1 },
    { q: 'Which city is the capital of Switzerland?', options: ['Zurich', 'Geneva', 'Bern', 'Basel'], answer: 2 },
    { q: 'What is the capital of South Korea?', options: ['Busan', 'Incheon', 'Seoul', 'Daegu'], answer: 2 },
    { q: 'Which city is the capital of Portugal?', options: ['Porto', 'Lisbon', 'Faro', 'Coimbra'], answer: 1 },
    { q: 'What is the capital of Kenya?', options: ['Mombasa', 'Nairobi', 'Kisumu', 'Nakuru'], answer: 1 },
    { q: 'Which city is the capital of Norway?', options: ['Bergen', 'Oslo', 'Trondheim', 'Stavanger'], answer: 1 },
  ],
  science: [
    { q: 'Which planet has the most prominent ring system?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answer: 1 },
    { q: 'What is the chemical symbol for Gold?', options: ['Gd', 'Go', 'Au', 'Ag'], answer: 2 },
    { q: 'Approximately how fast does light travel in a vacuum?', options: ['300,000 km/s', '150,000 km/s', '30,000 km/s', '1,000,000 km/s'], answer: 0 },
    { q: 'Which organelle produces most cellular ATP?', options: ['Ribosome', 'Golgi body', 'Mitochondrion', 'Lysosome'], answer: 2 },
    { q: 'What gas makes up about 78% of Earth’s atmosphere?', options: ['Oxygen', 'Argon', 'Carbon Dioxide', 'Nitrogen'], answer: 3 },
    { q: 'What is the SI unit of electrical resistance?', options: ['Volt', 'Ampere', 'Ohm', 'Watt'], answer: 2 },
    { q: 'Which particle carries a negative electric charge?', options: ['Proton', 'Neutron', 'Electron', 'Photon'], answer: 2 },
    { q: 'At sea level, pure water boils at what Celsius temperature?', options: ['90°C', '100°C', '110°C', '212°C'], answer: 1 },
    { q: 'Which blood cells carry oxygen via hemoglobin?', options: ['Red blood cells', 'White blood cells', 'Platelets', 'Plasma cells'], answer: 0 },
    { q: 'What force keeps planets orbiting the Sun?', options: ['Magnetism', 'Gravity', 'Friction', 'Strong nuclear'], answer: 1 },
  ],
  history: [
    { q: 'Who invented the movable-type printing press in Europe around 1440?', options: ['Galileo Galilei', 'Johannes Gutenberg', 'Leonardo da Vinci', 'Isaac Newton'], answer: 1 },
    { q: 'In which year did Apollo 11 land humans on the Moon?', options: ['1965', '1969', '1972', '1959'], answer: 1 },
    { q: 'Which ancient civilization built Machu Picchu?', options: ['Maya', 'Aztec', 'Inca', 'Olmec'], answer: 2 },
    { q: 'Who pioneered the polio vaccine in the 1950s?', options: ['Louis Pasteur', 'Jonas Salk', 'Alexander Fleming', 'Edward Jenner'], answer: 1 },
    { q: 'The Rosetta Stone helped scholars decipher which script?', options: ['Cuneiform', 'Linear B', 'Egyptian Hieroglyphs', 'Runes'], answer: 2 },
    { q: 'Which canal connects the Mediterranean Sea and the Red Sea?', options: ['Panama Canal', 'Suez Canal', 'Erie Canal', 'Kiel Canal'], answer: 1 },
    { q: 'Who wrote the 1687 work "Principia Mathematica"?', options: ['Robert Hooke', 'Isaac Newton', 'Johannes Kepler', 'Nikola Tesla'], answer: 1 },
    { q: 'Which empire constructed the Colosseum in Rome?', options: ['Byzantine', 'Roman', 'Ottoman', 'Greek'], answer: 1 },
    { q: 'Which explorer’s expedition completed the first circumnavigation of Earth?', options: ['Magellan / Elcano', 'Vasco da Gama', 'Marco Polo', 'James Cook'], answer: 0 },
    { q: 'Ada Lovelace is celebrated for writing the first algorithm for what machine?', options: ['Steam Locomotive', 'Analytical Engine', 'Telegraph', 'Spinning Jenny'], answer: 1 },
  ],
};

export const TriviaQuizGame: React.FC<GameProps> = ({ game, onScore }) => {
  const bank = TRIVIA_BANKS[game.variant] ?? TRIVIA_BANKS.capitals;
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const cur = bank[idx];

  const restart = () => {
    setIdx(0);
    setScore(0);
    setPicked(null);
    setDone(false);
  };

  const select = (optIdx: number) => {
    if (picked !== null || done) return;
    setPicked(optIdx);
    let nextScore = score;
    if (optIdx === cur.answer) {
      nextScore += 100;
      setScore(nextScore);
      playSound('score');
    } else {
      playSound('hit');
    }
    setTimeout(() => {
      if (idx + 1 >= bank.length) {
        setDone(true);
        onScore(nextScore);
        playSound('win');
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 650);
  };

  return (
    <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>Question <strong className="font-mono tabular-nums text-slate-900">{idx + 1} / {bank.length}</strong></span>
        <span>Score: <strong className="font-mono tabular-nums text-slate-900">{score}</strong></span>
      </div>

      {done ? (
        <div className="text-center py-6 flex flex-col items-center gap-4">
          <h3 className="text-2xl font-bold font-display">Quiz Complete</h3>
          <p className="text-slate-600">Final Score: <strong className="font-mono text-slate-900">{score} / {bank.length * 100}</strong></p>
          <button type="button" onClick={restart} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium cursor-pointer">
            Play Again
          </button>
        </div>
      ) : (
        <>
          <h3 className="text-lg font-semibold text-slate-900 leading-snug">{cur.q}</h3>
          <div className="flex flex-col gap-2.5">
            {cur.options.map((opt, i) => {
              const isCorrect = i === cur.answer;
              const isSelected = i === picked;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => select(i)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    picked === null
                      ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                      : isCorrect
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : isSelected
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

// 87: Odd Word Out
const ODD_SETS = [
  { words: ['Mercury', 'Venus', 'Orion', 'Mars'], odd: 2, reason: 'Orion is a constellation; the rest are planets.' },
  { words: ['Violin', 'Cello', 'Flute', 'Viola'], odd: 2, reason: 'Flute is a woodwind; the rest are bowed strings.' },
  { words: ['Square', 'Triangle', 'Cube', 'Hexagon'], odd: 2, reason: 'Cube is 3D; the rest are 2D polygons.' },
  { words: ['Copper', 'Iron', 'Quartz', 'Nickel'], odd: 2, reason: 'Quartz is a silicate mineral; the rest are metals.' },
  { words: ['Oak', 'Maple', 'Fern', 'Cedar'], odd: 2, reason: 'Fern is a spore plant, not a tree.' },
  { words: ['Paris', 'London', 'Tokyo', 'Sahara'], odd: 3, reason: 'Sahara is a desert; the rest are capital cities.' },
];

export const OddOneOutGame: React.FC<GameProps> = ({ onScore }) => {
  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [note, setNote] = useState('');

  const cur = ODD_SETS[idx % ODD_SETS.length];

  const pick = (i: number) => {
    if (i === cur.odd) {
      const ns = streak + 1;
      setStreak(ns);
      onScore(ns);
      setNote(`Correct — ${cur.reason}`);
      playSound('win');
    } else {
      setStreak(0);
      setNote(`Not quite — ${cur.reason}`);
      playSound('lose');
    }
    setTimeout(() => {
      setIdx((p) => p + 1);
      setNote('');
    }, 1100);
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <span>Streak: <strong className="font-mono tabular-nums">{streak}</strong></span>
        <span className="text-slate-500">Pick the 1 outlier</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {cur.words.map((w, i) => (
          <button
            key={w}
            type="button"
            onClick={() => pick(i)}
            className="py-4 bg-slate-50 hover:bg-slate-900 hover:text-white border border-slate-200 rounded-xl font-semibold text-base cursor-pointer transition-colors"
          >
            {w}
          </button>
        ))}
      </div>
      {note && <p className="text-sm text-slate-700 font-medium">{note}</p>}
    </div>
  );
};

// 88: Rhyme Finder
const RHYME_ROUNDS = [
  { prompt: 'LIGHT', options: ['BRIGHT', 'HEAVY', 'LAMP', 'DARK'], ans: 0 },
  { prompt: 'STONE', options: ['ROCK', 'THRONE', 'PEBBLE', 'BRICK'], ans: 1 },
  { prompt: 'FLAME', options: ['FIRE', 'SPARK', 'CLAIM', 'HEAT'], ans: 2 },
  { prompt: 'CROWN', options: ['KING', 'GOLD', 'TOWN', 'ROYAL'], ans: 2 },
  { prompt: 'STREAM', options: ['RIVER', 'DREAM', 'BROOK', 'WATER'], ans: 1 },
  { prompt: 'CHASE', options: ['RUN', 'FAST', 'GRACE', 'TRACK'], ans: 2 },
];

export const RhymeChainGame: React.FC<GameProps> = ({ onScore }) => {
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);

  const cur = RHYME_ROUNDS[idx % RHYME_ROUNDS.length];

  const pick = (i: number) => {
    if (i === cur.ans) {
      const ns = score + 20;
      setScore(ns);
      onScore(ns);
      playSound('score');
    } else {
      playSound('hit');
    }
    setIdx((p) => p + 1);
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex items-center justify-between text-sm">
        <span>Score: <strong className="font-mono tabular-nums">{score}</strong></span>
        <span className="text-slate-500">Pick the true rhyme</span>
      </div>
      <div className="w-full py-5 bg-slate-900 text-white rounded-xl text-center font-display font-bold text-3xl tracking-wide">
        {cur.prompt}
      </div>
      <div className="grid grid-cols-2 gap-3 w-full">
        {cur.options.map((w, i) => (
          <button
            key={w}
            type="button"
            onClick={() => pick(i)}
            className="py-3.5 bg-slate-50 hover:bg-amber-400 hover:text-slate-950 border border-slate-200 rounded-xl font-semibold cursor-pointer transition-colors"
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  );
};
