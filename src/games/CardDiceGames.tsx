import React, { useCallback, useEffect, useState } from 'react';
import { GameProps } from './types';
import { playSound } from '../utils/sound';

type Suit = '♠' | '♥' | '♦' | '♣';
interface Card {
  suit: Suit;
  rank: number; // 1=A .. 13=K
  faceUp?: boolean;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const rankLabel = (r: number) => (r === 1 ? 'A' : r === 11 ? 'J' : r === 12 ? 'Q' : r === 13 ? 'K' : String(r));
const isRed = (s: Suit) => s === '♥' || s === '♦';

function createDeck(faceUp = true): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) deck.push({ suit, rank, faceUp });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const CardView: React.FC<{
  card: Card;
  selected?: boolean;
  onClick?: () => void;
  small?: boolean;
}> = ({ card, selected, onClick, small }) => {
  if (card.faceUp === false) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${small ? 'w-11 h-16' : 'w-14 h-20'} rounded-lg bg-slate-800 border-2 border-slate-300 flex items-center justify-center text-slate-400 text-xs font-mono shrink-0`}
      >
        ••
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${small ? 'w-11 h-16 text-xs' : 'w-14 h-20 text-sm'} rounded-lg bg-white border-2 ${
        selected ? 'border-amber-400 -translate-y-1.5' : 'border-slate-200'
      } shadow-sm flex flex-col items-center justify-between p-1.5 font-bold shrink-0 cursor-pointer transition-transform ${
        isRed(card.suit) ? 'text-rose-600' : 'text-slate-900'
      }`}
    >
      <span className="self-start leading-none">{rankLabel(card.rank)}</span>
      <span className={small ? 'text-base' : 'text-xl'}>{card.suit}</span>
      <span className="self-end leading-none">{rankLabel(card.rank)}</span>
    </button>
  );
};

// 61: Blackjack 21
export const BlackjackGame: React.FC<GameProps> = ({ onScore }) => {
  const [bank, setBank] = useState(500);
  const [bet, setBet] = useState(25);
  const [deck, setDeck] = useState<Card[]>(() => createDeck());
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [phase, setPhase] = useState<'BET' | 'TURN' | 'DONE'>('BET');
  const [msg, setMsg] = useState('Place your wager and deal.');

  const handValue = (cards: Card[]) => {
    let total = 0;
    let aces = 0;
    for (const c of cards) {
      if (c.rank === 1) {
        total += 11;
        aces++;
      } else {
        total += Math.min(10, c.rank);
      }
    }
    while (total > 21 && aces > 0) {
      total -= 10;
      aces--;
    }
    return total;
  };

  const deal = () => {
    if (bank < bet) return;
    const d = deck.length < 15 ? createDeck() : [...deck];
    const p = [d.pop()!, d.pop()!];
    const dl = [d.pop()!, { ...d.pop()!, faceUp: false }];
    setDeck(d);
    setPlayer(p);
    setDealer(dl);
    setBank((b) => b - bet);
    setPhase('TURN');
    setMsg('Hit, Stand, or Double Down.');
    playSound('flip');

    if (handValue(p) === 21) {
      const revealed = dl.map((c) => ({ ...c, faceUp: true }));
      setDealer(revealed);
      const payout = Math.round(bet * 2.5);
      const nextBank = bank - bet + payout;
      setBank(nextBank);
      onScore(nextBank);
      setPhase('DONE');
      setMsg('Blackjack! Paid 3:2.');
      playSound('win');
    }
  };

  const settle = (pCards: Card[], dCards: Card[], curDeck: Card[], wager: number) => {
    const rev: Card[] = dCards.map((c) => ({ ...c, faceUp: true }));
    const workingDeck = [...curDeck];
    while (handValue(rev) < 17 && workingDeck.length > 0) {
      rev.push(workingDeck.pop()!);
    }
    setDealer(rev);
    setDeck(workingDeck);
    const pv = handValue(pCards);
    const dv = handValue(rev);
    let winAmt = 0;
    if (pv <= 21 && (dv > 21 || pv > dv)) {
      winAmt = wager * 2;
      setMsg(`You win ${wager}! (${pv} vs ${dv})`);
      playSound('win');
    } else if (pv <= 21 && pv === dv) {
      winAmt = wager;
      setMsg(`Push (${pv}). Wager returned.`);
      playSound('move');
    } else {
      setMsg(`Dealer wins (${dv} vs ${pv}).`);
      playSound('lose');
    }
    const nextBank = bank + winAmt;
    setBank(nextBank);
    onScore(nextBank);
    setPhase('DONE');
  };

  const hit = () => {
    if (phase !== 'TURN') return;
    const d = [...deck];
    const nextP = [...player, d.pop()!];
    setPlayer(nextP);
    setDeck(d);
    playSound('flip');
    if (handValue(nextP) > 21) {
      setDealer(dealer.map((c) => ({ ...c, faceUp: true })));
      setPhase('DONE');
      setMsg(`Bust (${handValue(nextP)})!`);
      playSound('lose');
    }
  };

  const doubleDown = () => {
    if (phase !== 'TURN' || bank < bet || player.length !== 2) return;
    const d = [...deck];
    const nextP = [...player, d.pop()!];
    setBank((b) => b - bet);
    setPlayer(nextP);
    if (handValue(nextP) > 21) {
      setDealer(dealer.map((c) => ({ ...c, faceUp: true })));
      setDeck(d);
      setPhase('DONE');
      setMsg(`Bust on double (${handValue(nextP)})!`);
      playSound('lose');
    } else {
      settle(nextP, dealer, d, bet * 2);
    }
  };

  return (
    <div className="w-full max-w-xl bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col gap-5">
      <div className="flex items-center justify-between text-sm">
        <span>Bank: <strong className="font-mono tabular-nums text-amber-300">${bank}</strong></span>
        <span>Bet: <strong className="font-mono tabular-nums">${bet}</strong></span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs text-emerald-200">Dealer {phase === 'DONE' ? `(${handValue(dealer)})` : ''}</span>
        <div className="flex gap-2 min-h-[5rem]">
          {dealer.map((c, i) => <CardView key={i} card={c} />)}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs text-emerald-200">Your Hand {player.length ? `(${handValue(player)})` : ''}</span>
        <div className="flex gap-2 min-h-[5rem]">
          {player.map((c, i) => <CardView key={i} card={c} />)}
        </div>
      </div>

      <p className="text-sm font-medium text-amber-100">{msg}</p>

      <div className="flex flex-wrap gap-2">
        {phase !== 'TURN' ? (
          <>
            {[10, 25, 50, 100].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setBet(v)}
                className={`px-3 py-2 rounded-lg text-xs font-mono cursor-pointer ${bet === v ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-emerald-900 text-white'}`}
              >
                ${v}
              </button>
            ))}
            <button type="button" onClick={deal} className="ml-auto px-5 py-2 bg-amber-400 text-slate-950 font-semibold rounded-lg text-sm cursor-pointer">
              Deal
            </button>
            {bank < 10 && (
              <button type="button" onClick={() => setBank(500)} className="px-4 py-2 bg-white text-slate-900 rounded-lg text-xs font-semibold cursor-pointer">
                Rebuy $500
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" onClick={hit} className="px-4 py-2 bg-white text-slate-900 font-semibold rounded-lg text-sm cursor-pointer">Hit</button>
            <button type="button" onClick={() => settle(player, dealer, deck, bet)} className="px-4 py-2 bg-amber-400 text-slate-950 font-semibold rounded-lg text-sm cursor-pointer">Stand</button>
            {player.length === 2 && bank >= bet && (
              <button type="button" onClick={doubleDown} className="px-4 py-2 bg-emerald-800 text-white font-semibold rounded-lg text-sm cursor-pointer">Double</button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// 62: High-Low Streak
export const HighLowGame: React.FC<GameProps> = ({ onScore }) => {
  const [deck, setDeck] = useState<Card[]>(() => createDeck());
  const [current, setCurrent] = useState<Card>(() => createDeck()[0]);
  const [streak, setStreak] = useState(0);
  const [msg, setMsg] = useState('Will the next card be Higher or Lower?');

  const guess = (dir: 'high' | 'low') => {
    const d = deck.length < 2 ? createDeck() : [...deck];
    const next = d.pop()!;
    setDeck(d);
    const win = dir === 'high' ? next.rank >= current.rank : next.rank <= current.rank;
    setCurrent(next);
    if (win) {
      const ns = streak + 1;
      setStreak(ns);
      onScore(ns);
      setMsg(`Correct! (${rankLabel(next.rank)}${next.suit}) Streak: ${ns}`);
      playSound('score');
    } else {
      setStreak(0);
      setMsg(`Missed! Drew ${rankLabel(next.rank)}${next.suit}. Streak reset.`);
      playSound('lose');
    }
  };

  return (
    <div className="w-full max-w-md bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Streak: <strong className="font-mono text-amber-300">{streak}</strong></span>
        <span>Ace = Low (1)</span>
      </div>
      <CardView card={current} />
      <p className="text-sm text-emerald-100 text-center">{msg}</p>
      <div className="grid grid-cols-2 gap-3 w-full">
        <button type="button" onClick={() => guess('low')} className="py-3 bg-white text-slate-900 font-semibold rounded-xl cursor-pointer">Lower or Tie</button>
        <button type="button" onClick={() => guess('high')} className="py-3 bg-amber-400 text-slate-950 font-semibold rounded-xl cursor-pointer">Higher or Tie</button>
      </div>
    </div>
  );
};

// 63: Klondike Solitaire
export const KlondikeGame: React.FC<GameProps> = ({ onScore }) => {
  const [stock, setStock] = useState<Card[]>([]);
  const [waste, setWaste] = useState<Card[]>([]);
  const [foundations, setFoundations] = useState<Card[][]>([[], [], [], []]);
  const [tableau, setTableau] = useState<Card[][]>([[], [], [], [], [], [], []]);
  const [selected, setSelected] = useState<{ zone: 'waste' | 'tab'; col?: number; idx?: number } | null>(null);
  const [wins, setWins] = useState(0);

  const deal = useCallback(() => {
    const d = createDeck(false);
    const cols: Card[][] = Array.from({ length: 7 }, () => []);
    for (let c = 0; c < 7; c++) {
      for (let r = 0; r <= c; r++) {
        const card = d.pop()!;
        card.faceUp = r === c;
        cols[c].push(card);
      }
    }
    setTableau(cols);
    setStock(d);
    setWaste([]);
    setFoundations([[], [], [], []]);
    setSelected(null);
  }, []);

  useEffect(() => {
    deal();
  }, [deal]);

  const drawStock = () => {
    setSelected(null);
    if (stock.length === 0) {
      setStock([...waste].reverse().map((c) => ({ ...c, faceUp: false })));
      setWaste([]);
    } else {
      const next = [...stock];
      const top = { ...next.pop()!, faceUp: true };
      setStock(next);
      setWaste((w) => [...w, top]);
    }
    playSound('flip');
  };

  const tryMoveToFoundation = (card: Card): number => {
    return foundations.findIndex((f) => {
      if (f.length === 0) return card.rank === 1;
      const top = f[f.length - 1];
      return top.suit === card.suit && card.rank === top.rank + 1;
    });
  };

  const handleCardAction = (zone: 'waste' | 'tab', col?: number, idx?: number) => {
    if (zone === 'waste' && waste.length === 0) return;

    if (!selected) {
      if (zone === 'tab' && col !== undefined && idx !== undefined) {
        if (!tableau[col][idx]?.faceUp) return;
      }
      setSelected({ zone, col, idx });
      playSound('click');
      return;
    }

    // Attempt move from selected -> tab col
    if (zone === 'tab' && col !== undefined) {
      const movingCards =
        selected.zone === 'waste'
          ? [waste[waste.length - 1]]
          : tableau[selected.col!].slice(selected.idx!);
      const lead = movingCards[0];
      const targetCol = tableau[col];
      const targetTop = targetCol[targetCol.length - 1];

      const valid = !targetTop
        ? lead.rank === 13
        : targetTop.faceUp && isRed(targetTop.suit) !== isRed(lead.suit) && lead.rank === targetTop.rank - 1;

      if (valid) {
        if (selected.zone === 'waste') {
          setWaste((w) => w.slice(0, -1));
        } else {
          setTableau((prev) =>
            prev.map((c, ci) => {
              if (ci !== selected.col) return c;
              const rem = c.slice(0, selected.idx);
              if (rem.length > 0) rem[rem.length - 1] = { ...rem[rem.length - 1], faceUp: true };
              return rem;
            })
          );
        }
        setTableau((prev) => prev.map((c, ci) => (ci === col ? [...c, ...movingCards] : c)));
        setSelected(null);
        playSound('move');
        return;
      }
    }
    setSelected(null);
  };

  const moveSelectedToFoundation = () => {
    if (!selected) return;
    const card =
      selected.zone === 'waste'
        ? waste[waste.length - 1]
        : selected.idx === tableau[selected.col!].length - 1
        ? tableau[selected.col!][selected.idx!]
        : null;
    if (!card) return;
    const fIdx = tryMoveToFoundation(card);
    if (fIdx < 0) return;

    const nextF = foundations.map((f, i) => (i === fIdx ? [...f, card] : f));
    setFoundations(nextF);
    if (selected.zone === 'waste') {
      setWaste((w) => w.slice(0, -1));
    } else {
      setTableau((prev) =>
        prev.map((c, ci) => {
          if (ci !== selected.col) return c;
          const rem = c.slice(0, -1);
          if (rem.length > 0) rem[rem.length - 1] = { ...rem[rem.length - 1], faceUp: true };
          return rem;
        })
      );
    }
    setSelected(null);
    playSound('score');
    if (nextF.every((f) => f.length === 13)) {
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
    }
  };

  return (
    <div className="w-full max-w-3xl bg-[#0F5132] text-white rounded-2xl p-4 sm:p-6 border-4 border-[#3E2723] flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" onClick={drawStock} className="w-12 h-16 rounded-lg bg-slate-800 border-2 border-slate-300 text-xs font-mono cursor-pointer">
            {stock.length || '↻'}
          </button>
          {waste.length > 0 ? (
            <CardView
              small
              card={waste[waste.length - 1]}
              selected={selected?.zone === 'waste'}
              onClick={() => handleCardAction('waste')}
            />
          ) : (
            <div className="w-11 h-16 rounded-lg border border-emerald-400/40" />
          )}
        </div>

        <div className="flex items-center gap-2">
          {foundations.map((f, i) => (
            <button
              key={i}
              type="button"
              onClick={moveSelectedToFoundation}
              className="w-11 h-16 rounded-lg border border-emerald-300/60 bg-emerald-900/50 flex items-center justify-center text-sm font-bold cursor-pointer"
            >
              {f.length ? `${rankLabel(f[f.length - 1].rank)}${f[f.length - 1].suit}` : 'A'}
            </button>
          ))}
        </div>

        <button type="button" onClick={deal} className="px-3 py-1.5 bg-amber-400 text-slate-950 font-semibold rounded-lg text-xs cursor-pointer">
          New Deal
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 overflow-x-auto pb-4">
        {tableau.map((col, cIdx) => (
          <div key={cIdx} className="flex flex-col items-center min-h-[12rem]">
            {col.length === 0 ? (
              <button
                type="button"
                onClick={() => handleCardAction('tab', cIdx, 0)}
                className="w-11 h-16 rounded-lg border border-dashed border-emerald-300/50 text-xs text-emerald-200 cursor-pointer"
              >
                K
              </button>
            ) : (
              col.map((card, rIdx) => (
                <div key={rIdx} className={rIdx > 0 ? '-mt-10' : ''}>
                  <CardView
                    small
                    card={card}
                    selected={selected?.zone === 'tab' && selected.col === cIdx && selected.idx === rIdx}
                    onClick={() => handleCardAction('tab', cIdx, rIdx)}
                  />
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// 64: FreeCell
export const FreeCellGame: React.FC<GameProps> = ({ onScore }) => {
  const [free, setFree] = useState<(Card | null)[]>([null, null, null, null]);
  const [foundations, setFoundations] = useState<Card[][]>([[], [], [], []]);
  const [cols, setCols] = useState<Card[][]>(Array.from({ length: 8 }, () => []));
  const [sel, setSel] = useState<{ zone: 'free' | 'col'; idx: number } | null>(null);
  const [wins, setWins] = useState(0);

  const deal = useCallback(() => {
    const d = createDeck(true);
    const nextCols: Card[][] = Array.from({ length: 8 }, () => []);
    d.forEach((c, i) => nextCols[i % 8].push(c));
    setCols(nextCols);
    setFree([null, null, null, null]);
    setFoundations([[], [], [], []]);
    setSel(null);
  }, []);

  useEffect(() => {
    deal();
  }, [deal]);

  const getSelectedCard = () => {
    if (!sel) return null;
    if (sel.zone === 'free') return free[sel.idx];
    const col = cols[sel.idx];
    return col[col.length - 1] ?? null;
  };

  const removeSelected = () => {
    if (!sel) return;
    if (sel.zone === 'free') {
      setFree((f) => f.map((c, i) => (i === sel.idx ? null : c)));
    } else {
      setCols((prev) => prev.map((col, i) => (i === sel.idx ? col.slice(0, -1) : col)));
    }
    setSel(null);
  };

  const clickFree = (idx: number) => {
    if (!sel) {
      if (free[idx]) setSel({ zone: 'free', idx });
      return;
    }
    if (free[idx] === null) {
      const card = getSelectedCard();
      if (!card) return;
      setFree((f) => f.map((c, i) => (i === idx ? card : c)));
      removeSelected();
      playSound('move');
    } else {
      setSel({ zone: 'free', idx });
    }
  };

  const clickCol = (idx: number) => {
    if (!sel) {
      if (cols[idx].length > 0) setSel({ zone: 'col', idx });
      return;
    }
    if (sel.zone === 'col' && sel.idx === idx) {
      setSel(null);
      return;
    }
    const card = getSelectedCard();
    if (!card) return;
    const target = cols[idx];
    const top = target[target.length - 1];
    if (!top || (isRed(top.suit) !== isRed(card.suit) && card.rank === top.rank - 1)) {
      setCols((prev) => prev.map((col, i) => (i === idx ? [...col, card] : col)));
      removeSelected();
      playSound('move');
    } else {
      setSel(cols[idx].length > 0 ? { zone: 'col', idx } : null);
    }
  };

  const clickFoundation = (fIdx: number) => {
    const card = getSelectedCard();
    if (!card) return;
    const f = foundations[fIdx];
    const valid = f.length === 0 ? card.rank === 1 : f[f.length - 1].suit === card.suit && card.rank === f[f.length - 1].rank + 1;
    if (!valid) return;
    const nextF = foundations.map((st, i) => (i === fIdx ? [...st, card] : st));
    setFoundations(nextF);
    removeSelected();
    playSound('score');
    if (nextF.every((st) => st.length === 13)) {
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
    }
  };

  return (
    <div className="w-full max-w-3xl bg-[#0F5132] text-white rounded-2xl p-4 sm:p-6 border-4 border-[#3E2723] flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {free.map((c, i) =>
            c ? (
              <CardView key={i} small card={c} selected={sel?.zone === 'free' && sel.idx === i} onClick={() => clickFree(i)} />
            ) : (
              <button key={i} type="button" onClick={() => clickFree(i)} className="w-11 h-16 rounded-lg border border-emerald-300/50 bg-emerald-900/40 text-xs cursor-pointer">
                Free
              </button>
            )
          )}
        </div>
        <div className="flex gap-1.5">
          {foundations.map((f, i) => (
            <button key={i} type="button" onClick={() => clickFoundation(i)} className="w-11 h-16 rounded-lg border border-amber-300/60 bg-emerald-900/60 text-xs font-bold cursor-pointer">
              {f.length ? `${rankLabel(f[f.length - 1].rank)}${f[f.length - 1].suit}` : 'A'}
            </button>
          ))}
        </div>
        <button type="button" onClick={deal} className="px-3 py-1.5 bg-amber-400 text-slate-950 font-semibold rounded-lg text-xs cursor-pointer">
          New Deal
        </button>
      </div>

      <div className="grid grid-cols-8 gap-1.5 overflow-x-auto pb-4">
        {cols.map((col, cIdx) => (
          <div key={cIdx} className="flex flex-col items-center min-h-[12rem]" onClick={() => col.length === 0 && clickCol(cIdx)}>
            {col.length === 0 ? (
              <div className="w-11 h-16 rounded-lg border border-dashed border-emerald-300/40" />
            ) : (
              col.map((c, rIdx) => (
                <div key={rIdx} className={rIdx > 0 ? '-mt-10' : ''}>
                  <CardView
                    small
                    card={c}
                    selected={sel?.zone === 'col' && sel.idx === cIdx && rIdx === col.length - 1}
                    onClick={() => clickCol(cIdx)}
                  />
                </div>
              ))
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// 65: Tri-Peaks Solitaire
export const TriPeaksGame: React.FC<GameProps> = ({ onScore }) => {
  const [peaks, setPeaks] = useState<(Card | null)[]>([]);
  const [stock, setStock] = useState<Card[]>([]);
  const [waste, setWaste] = useState<Card>({ suit: '♠', rank: 7, faceUp: true });
  const [score, setScore] = useState(0);

  const deal = useCallback(() => {
    const d = createDeck(true);
    setPeaks(d.slice(0, 18));
    setWaste(d[18]);
    setStock(d.slice(19));
    setScore(0);
  }, []);

  useEffect(() => {
    deal();
  }, [deal]);

  const clearCard = (idx: number) => {
    const card = peaks[idx];
    if (!card) return;
    const diff = Math.abs(card.rank - waste.rank);
    if (diff === 1 || diff === 12) {
      const next = peaks.map((p, i) => (i === idx ? null : p));
      setPeaks(next);
      setWaste(card);
      const ns = score + 25;
      setScore(ns);
      onScore(ns);
      playSound('score');
      if (next.every((c) => c === null)) playSound('win');
    } else {
      playSound('hit');
    }
  };

  const draw = () => {
    if (stock.length === 0) return;
    const next = [...stock];
    setWaste(next.pop()!);
    setStock(next);
    playSound('flip');
  };

  return (
    <div className="w-full max-w-xl bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Score: <strong className="font-mono text-amber-300">{score}</strong></span>
        <span>Remaining: <strong className="font-mono">{peaks.filter(Boolean).length}</strong></span>
        <button type="button" onClick={deal} className="px-3 py-1 bg-amber-400 text-slate-950 font-semibold rounded-lg text-xs cursor-pointer">New Peaks</button>
      </div>

      <div className="grid grid-cols-6 gap-2">
        {peaks.map((c, i) =>
          c ? (
            <CardView key={i} small card={c} onClick={() => clearCard(i)} />
          ) : (
            <div key={i} className="w-11 h-16 rounded-lg border border-emerald-400/20" />
          )
        )}
      </div>

      <div className="flex items-center gap-4 pt-2">
        <button type="button" onClick={draw} className="px-4 py-3 bg-slate-800 border-2 border-slate-300 rounded-lg text-xs font-mono cursor-pointer">
          Draw ({stock.length})
        </button>
        <CardView card={waste} />
      </div>
    </div>
  );
};

// 66: War Card Battle
export const WarCardGame: React.FC<GameProps> = ({ onScore }) => {
  const [bank, setBank] = useState(200);
  const [pCard, setPCard] = useState<Card | null>(null);
  const [bCard, setBCard] = useState<Card | null>(null);
  const [msg, setMsg] = useState('Draw to battle the House card ($20/hand).');

  const draw = () => {
    const d = createDeck(true);
    const p = d[0];
    const b = d[1];
    setPCard(p);
    setBCard(b);
    const pr = p.rank === 1 ? 14 : p.rank;
    const br = b.rank === 1 ? 14 : b.rank;
    let delta = 0;
    if (pr > br) {
      delta = 20;
      setMsg('You win +$20!');
      playSound('score');
    } else if (pr < br) {
      delta = -20;
      setMsg('House wins -$20.');
      playSound('hit');
    } else {
      // War tie resolved immediately with extra stake
      const wp = d[2].rank === 1 ? 14 : d[2].rank;
      const wb = d[3].rank === 1 ? 14 : d[3].rank;
      delta = wp >= wb ? 40 : -40;
      setMsg(wp >= wb ? 'WAR WON! +$40!' : 'WAR LOST! -$40.');
      playSound(wp >= wb ? 'win' : 'lose');
    }
    const next = Math.max(0, bank + delta);
    setBank(next);
    onScore(next);
  };

  return (
    <div className="w-full max-w-md bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Bank: <strong className="font-mono text-amber-300">${bank}</strong></span>
        {bank === 0 && (
          <button type="button" onClick={() => setBank(200)} className="text-xs underline cursor-pointer">Reset $200</button>
        )}
      </div>
      <div className="flex items-center gap-8 min-h-[6rem]">
        <div className="text-center">
          <div className="text-xs text-emerald-200 mb-1">You</div>
          {pCard ? <CardView card={pCard} /> : <div className="w-14 h-20 rounded-lg border border-emerald-300/40" />}
        </div>
        <div className="text-center">
          <div className="text-xs text-emerald-200 mb-1">House</div>
          {bCard ? <CardView card={bCard} /> : <div className="w-14 h-20 rounded-lg border border-emerald-300/40" />}
        </div>
      </div>
      <p className="text-sm text-amber-100">{msg}</p>
      <button type="button" disabled={bank < 20} onClick={draw} className="w-full py-3 bg-amber-400 text-slate-950 font-semibold rounded-xl cursor-pointer disabled:opacity-50">
        Battle ($20)
      </button>
    </div>
  );
};

// 67: Crazy Eights
export const CrazyEightsGame: React.FC<GameProps> = ({ onScore }) => {
  const [deck, setDeck] = useState<Card[]>([]);
  const [hand, setHand] = useState<Card[]>([]);
  const [bot, setBot] = useState<Card[]>([]);
  const [top, setTop] = useState<Card>({ suit: '♠', rank: 5, faceUp: true });
  const [activeSuit, setActiveSuit] = useState<Suit>('♠');
  const [wins, setWins] = useState(0);
  const [winner, setWinner] = useState<0 | 1 | 2>(0);

  const deal = useCallback(() => {
    const d = createDeck(true);
    const p = d.splice(0, 7);
    const b = d.splice(0, 7);
    const t = d.pop()!;
    setHand(p);
    setBot(b);
    setTop(t);
    setActiveSuit(t.suit);
    setDeck(d);
    setWinner(0);
  }, []);

  useEffect(() => {
    deal();
  }, [deal]);

  const canPlay = (c: Card) => c.rank === 8 || c.suit === activeSuit || c.rank === top.rank;

  const botMove = (curTop: Card, curSuit: Suit, curBot: Card[], curDeck: Card[]) => {
    setTimeout(() => {
      const idx = curBot.findIndex((c) => c.rank === 8 || c.suit === curSuit || c.rank === curTop.rank);
      let nextBot = [...curBot];
      let nextDeck = [...curDeck];
      let nextTop = curTop;
      let nextSuit = curSuit;

      if (idx >= 0) {
        nextTop = nextBot.splice(idx, 1)[0];
        nextSuit = nextTop.suit;
      } else if (nextDeck.length > 0) {
        nextBot.push(nextDeck.pop()!);
      }
      setBot(nextBot);
      setDeck(nextDeck);
      setTop(nextTop);
      setActiveSuit(nextSuit);
      playSound('move');
      if (nextBot.length === 0) {
        setWinner(2);
        playSound('lose');
      }
    }, 450);
  };

  const playCard = (idx: number) => {
    if (winner) return;
    const c = hand[idx];
    if (!canPlay(c)) return;
    const nextHand = hand.filter((_, i) => i !== idx);
    setHand(nextHand);
    setTop(c);
    setActiveSuit(c.suit);
    playSound('flip');
    if (nextHand.length === 0) {
      setWinner(1);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
      return;
    }
    botMove(c, c.suit, bot, deck);
  };

  const drawCard = () => {
    if (winner || deck.length === 0) return;
    const nextDeck = [...deck];
    const c = nextDeck.pop()!;
    setDeck(nextDeck);
    setHand((h) => [...h, c]);
    playSound('flip');
    botMove(top, activeSuit, bot, nextDeck);
  };

  return (
    <div className="w-full max-w-xl bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Bot Cards: <strong className="font-mono">{bot.length}</strong></span>
        <span>Wins: <strong className="font-mono text-amber-300">{wins}</strong></span>
        <button type="button" onClick={deal} className="px-3 py-1 bg-amber-400 text-slate-950 font-semibold rounded-lg text-xs cursor-pointer">New Hand</button>
      </div>

      <div className="flex items-center gap-4">
        <button type="button" onClick={drawCard} className="px-4 py-3 bg-slate-800 border-2 border-slate-300 rounded-lg text-xs font-mono cursor-pointer">
          Draw ({deck.length})
        </button>
        <CardView card={top} />
        <span className="text-sm text-amber-200 font-semibold">Suit: {activeSuit}</span>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {hand.map((c, i) => (
          <div key={i} className={canPlay(c) ? '' : 'opacity-50'}>
            <CardView small card={c} onClick={() => playCard(i)} />
          </div>
        ))}
      </div>

      {winner !== 0 && (
        <p className="text-sm font-bold text-amber-300">
          {winner === 1 ? 'You emptied your hand first!' : 'Bot emptied its hand first.'}
        </p>
      )}
    </div>
  );
};

// 68: Jacks or Better Video Poker
export const VideoPokerGame: React.FC<GameProps> = ({ onScore }) => {
  const [credits, setCredits] = useState(200);
  const [hand, setHand] = useState<Card[]>([]);
  const [deck, setDeck] = useState<Card[]>([]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [stage, setStage] = useState<'READY' | 'HOLD'>('READY');
  const [result, setResult] = useState('Deal 5 cards ($10) to start.');

  const evaluate = (cards: Card[]) => {
    const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
    const suits = cards.map((c) => c.suit);
    const flush = suits.every((s) => s === suits[0]);
    const straight =
      ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1) ||
      (ranks[0] === 1 && ranks[1] === 10 && ranks[2] === 11 && ranks[3] === 12 && ranks[4] === 13);

    const counts: Record<number, number> = {};
    ranks.forEach((r) => (counts[r] = (counts[r] ?? 0) + 1));
    const vals = Object.values(counts).sort((a, b) => b - a);

    if (flush && straight && ranks[0] === 1 && ranks[4] === 13) return { name: 'Royal Flush', mult: 250 };
    if (flush && straight) return { name: 'Straight Flush', mult: 50 };
    if (vals[0] === 4) return { name: 'Four of a Kind', mult: 25 };
    if (vals[0] === 3 && vals[1] === 2) return { name: 'Full House', mult: 9 };
    if (flush) return { name: 'Flush', mult: 6 };
    if (straight) return { name: 'Straight', mult: 4 };
    if (vals[0] === 3) return { name: 'Three of a Kind', mult: 3 };
    if (vals[0] === 2 && vals[1] === 2) return { name: 'Two Pair', mult: 2 };
    const highPair = Object.entries(counts).some(([r, cnt]) => cnt === 2 && (Number(r) === 1 || Number(r) >= 11));
    if (highPair) return { name: 'Jacks or Better', mult: 1 };
    return { name: 'No Win', mult: 0 };
  };

  const dealOrDraw = () => {
    if (stage === 'READY') {
      if (credits < 10) return;
      const d = createDeck(true);
      setHand(d.slice(0, 5));
      setDeck(d.slice(5));
      setHeld([false, false, false, false, false]);
      setCredits((c) => c - 10);
      setStage('HOLD');
      setResult('Click cards to HOLD, then click Draw.');
      playSound('flip');
    } else {
      const d = [...deck];
      const next = hand.map((c, i) => (held[i] ? c : d.pop()!));
      setHand(next);
      setStage('READY');
      const res = evaluate(next);
      const payout = res.mult * 10;
      const nextCredits = credits + payout;
      setCredits(nextCredits);
      onScore(nextCredits);
      setResult(payout > 0 ? `${res.name}! Won $${payout}` : 'No qualifying hand.');
      playSound(payout > 0 ? 'win' : 'lose');
    }
  };

  return (
    <div className="w-full max-w-xl bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Credits: <strong className="font-mono text-amber-300">${credits}</strong></span>
        {credits < 10 && <button type="button" onClick={() => setCredits(200)} className="underline text-xs cursor-pointer">Refill $200</button>}
      </div>

      <div className="flex flex-wrap justify-center gap-2 min-h-[6.5rem]">
        {hand.map((c, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <CardView
              card={c}
              selected={held[i]}
              onClick={() => stage === 'HOLD' && setHeld((h) => h.map((v, idx) => (idx === i ? !v : v)))}
            />
            {stage === 'HOLD' && <span className="text-[10px] font-mono text-amber-300">{held[i] ? 'HELD' : ''}</span>}
          </div>
        ))}
      </div>

      <p className="text-sm text-amber-100">{result}</p>

      <button type="button" onClick={dealOrDraw} className="w-full py-3 bg-amber-400 text-slate-950 font-semibold rounded-xl cursor-pointer">
        {stage === 'READY' ? 'Deal ($10)' : 'Draw Replacements'}
      </button>
    </div>
  );
};

// 69: Punto Banco (Baccarat)
export const BaccaratGame: React.FC<GameProps> = ({ onScore }) => {
  const [bank, setBank] = useState(500);
  const [side, setSide] = useState<'player' | 'banker' | 'tie'>('player');
  const [pHand, setPHand] = useState<Card[]>([]);
  const [bHand, setBHand] = useState<Card[]>([]);
  const [msg, setMsg] = useState('Back Player, Banker, or Tie ($25 stake).');

  const pt = (c: Card) => (c.rank >= 10 ? 0 : c.rank);
  const sum = (cs: Card[]) => cs.reduce((a, c) => a + pt(c), 0) % 10;

  const deal = () => {
    if (bank < 25) return;
    const d = createDeck(true);
    const p = [d.pop()!, d.pop()!];
    const b = [d.pop()!, d.pop()!];
    let ps = sum(p);
    let bs = sum(b);

    if (ps < 8 && bs < 8) {
      let p3Val: number | null = null;
      if (ps <= 5) {
        const c = d.pop()!;
        p.push(c);
        p3Val = pt(c);
      }
      if (p3Val === null) {
        if (bs <= 5) b.push(d.pop()!);
      } else {
        if (
          bs <= 2 ||
          (bs === 3 && p3Val !== 8) ||
          (bs === 4 && p3Val >= 2 && p3Val <= 7) ||
          (bs === 5 && p3Val >= 4 && p3Val <= 7) ||
          (bs === 6 && (p3Val === 6 || p3Val === 7))
        ) {
          b.push(d.pop()!);
        }
      }
      ps = sum(p);
      bs = sum(b);
    }

    setPHand(p);
    setBHand(b);
    const winner = ps > bs ? 'player' : bs > ps ? 'banker' : 'tie';
    let payout = 0;
    if (winner === side) {
      payout = side === 'tie' ? 25 * 9 : 50;
      playSound('win');
    } else if (winner === 'tie') {
      payout = 25;
      playSound('move');
    } else {
      playSound('lose');
    }
    const nextBank = bank - 25 + payout;
    setBank(nextBank);
    onScore(nextBank);
    setMsg(`Player ${ps} · Banker ${bs} — ${winner.toUpperCase()} wins!`);
  };

  return (
    <div className="w-full max-w-md bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col gap-4">
      <div className="flex justify-between text-sm">
        <span>Bank: <strong className="font-mono text-amber-300">${bank}</strong></span>
        {bank < 25 && <button type="button" onClick={() => setBank(500)} className="underline text-xs cursor-pointer">Refill $500</button>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="text-xs text-emerald-200 mb-1">Player ({sum(pHand)})</div>
          <div className="flex gap-1">{pHand.map((c, i) => <CardView key={i} small card={c} />)}</div>
        </div>
        <div>
          <div className="text-xs text-emerald-200 mb-1">Banker ({sum(bHand)})</div>
          <div className="flex gap-1">{bHand.map((c, i) => <CardView key={i} small card={c} />)}</div>
        </div>
      </div>

      <p className="text-sm text-amber-100">{msg}</p>

      <div className="grid grid-cols-3 gap-2">
        {(['player', 'banker', 'tie'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            className={`py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              side === s ? 'bg-amber-400 text-slate-950' : 'bg-emerald-900 text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <button type="button" onClick={deal} className="w-full py-3 bg-white text-slate-900 font-semibold rounded-xl cursor-pointer">
        Deal ($25)
      </button>
    </div>
  );
};

// 70: Five-Dice Yacht (Yahtzee)
const YAHTZEE_CATS = [
  'Ones', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
  'Three of a Kind', 'Four of a Kind', 'Full House', 'Small Straight', 'Large Straight', 'Yacht (50)', 'Chance',
] as const;

export const YahtzeeGame: React.FC<GameProps> = ({ onScore }) => {
  const [dice, setDice] = useState([1, 2, 3, 4, 5]);
  const [held, setHeld] = useState([false, false, false, false, false]);
  const [rollsLeft, setRollsLeft] = useState(3);
  const [scores, setScores] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(YAHTZEE_CATS.map((c) => [c, null]))
  );

  const reset = () => {
    setDice([1, 2, 3, 4, 5]);
    setHeld([false, false, false, false, false]);
    setRollsLeft(3);
    setScores(Object.fromEntries(YAHTZEE_CATS.map((c) => [c, null])));
  };

  const roll = () => {
    if (rollsLeft <= 0) return;
    setDice((d) => d.map((v, i) => (held[i] ? v : 1 + Math.floor(Math.random() * 6))));
    setRollsLeft((r) => r - 1);
    playSound('click');
  };

  const calcCategory = (cat: string, d: number[]) => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    d.forEach((v) => counts[v]++);
    const sum = d.reduce((a, b) => a + b, 0);
    const uniq = [...new Set(d)].sort((a, b) => a - b).join('');
    switch (cat) {
      case 'Ones': return counts[1] * 1;
      case 'Twos': return counts[2] * 2;
      case 'Threes': return counts[3] * 3;
      case 'Fours': return counts[4] * 4;
      case 'Fives': return counts[5] * 5;
      case 'Sixes': return counts[6] * 6;
      case 'Three of a Kind': return counts.some((c) => c >= 3) ? sum : 0;
      case 'Four of a Kind': return counts.some((c) => c >= 4) ? sum : 0;
      case 'Full House': return counts.includes(3) && counts.includes(2) ? 25 : 0;
      case 'Small Straight': return /1234|2345|3456/.test(uniq) ? 30 : 0;
      case 'Large Straight': return uniq === '12345' || uniq === '23456' ? 40 : 0;
      case 'Yacht (50)': return counts.some((c) => c === 5) ? 50 : 0;
      case 'Chance': return sum;
      default: return 0;
    }
  };

  const scoreCategory = (cat: string) => {
    if (scores[cat] !== null || rollsLeft === 3) return;
    const pts = calcCategory(cat, dice);
    const next = { ...scores, [cat]: pts };
    setScores(next);
    setHeld([false, false, false, false, false]);
    setRollsLeft(3);
    playSound('score');

    const total = Object.values(next).reduce((a, b) => (a ?? 0) + (b ?? 0), 0) ?? 0;
    onScore(total);
  };

  const totalScore = Object.values(scores).reduce((a, b) => (a ?? 0) + (b ?? 0), 0) ?? 0;

  return (
    <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <span>Total: <strong className="font-mono tabular-nums">{totalScore}</strong></span>
        <span>Rolls Left: <strong className="font-mono">{rollsLeft}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 bg-slate-100 rounded-lg text-xs cursor-pointer">New Card</button>
      </div>

      <div className="flex justify-center gap-3">
        {dice.map((d, i) => (
          <button
            key={i}
            type="button"
            onClick={() => rollsLeft < 3 && setHeld((h) => h.map((v, idx) => (idx === i ? !v : v)))}
            className={`w-12 h-12 rounded-xl border-2 font-mono font-bold text-xl cursor-pointer ${
              held[i] ? 'bg-amber-400 border-amber-600 text-slate-950' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <button type="button" onClick={roll} disabled={rollsLeft <= 0} className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50">
        {rollsLeft === 3 ? 'Roll Dice' : `Roll Unheld (${rollsLeft} left)`}
      </button>

      <div className="grid grid-cols-2 gap-1.5 text-xs">
        {YAHTZEE_CATS.map((cat) => {
          const val = scores[cat];
          const preview = rollsLeft < 3 ? calcCategory(cat, dice) : null;
          return (
            <button
              key={cat}
              type="button"
              disabled={val !== null || rollsLeft === 3}
              onClick={() => scoreCategory(cat)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border text-left cursor-pointer ${
                val !== null
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-200 hover:bg-amber-50'
              }`}
            >
              <span>{cat}</span>
              <strong className="font-mono">{val !== null ? val : preview ?? '—'}</strong>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// 71: Pig Dice Duel
export const PigDiceGame: React.FC<GameProps> = ({ onScore }) => {
  const [pTotal, setPTotal] = useState(0);
  const [bTotal, setBTotal] = useState(0);
  const [turnPts, setTurnPts] = useState(0);
  const [die, setDie] = useState(1);
  const [wins, setWins] = useState(0);
  const [over, setOver] = useState(false);

  const reset = () => {
    setPTotal(0);
    setBTotal(0);
    setTurnPts(0);
    setOver(false);
  };

  const botPlay = (curBot: number) => {
    let bTurn = 0;
    while (bTurn < 16 && curBot + bTurn < 100) {
      const r = 1 + Math.floor(Math.random() * 6);
      if (r === 1) {
        bTurn = 0;
        break;
      }
      bTurn += r;
    }
    const nextB = curBot + bTurn;
    setBTotal(nextB);
    if (nextB >= 100) {
      setOver(true);
      playSound('lose');
    } else {
      playSound('move');
    }
  };

  const roll = () => {
    if (over) return;
    const r = 1 + Math.floor(Math.random() * 6);
    setDie(r);
    if (r === 1) {
      setTurnPts(0);
      playSound('hit');
      setTimeout(() => botPlay(bTotal), 350);
    } else {
      setTurnPts((t) => t + r);
      playSound('click');
    }
  };

  const hold = () => {
    if (over || turnPts === 0) return;
    const nextP = pTotal + turnPts;
    setPTotal(nextP);
    setTurnPts(0);
    if (nextP >= 100) {
      setOver(true);
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
    } else {
      playSound('score');
      setTimeout(() => botPlay(bTotal), 350);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>You: <strong className="font-mono">{pTotal}/100</strong></span>
        <span>Bot: <strong className="font-mono">{bTotal}/100</strong></span>
        <span>Wins: <strong className="font-mono">{wins}</strong></span>
      </div>
      <div className="w-20 h-20 rounded-2xl bg-slate-900 text-amber-400 font-mono font-bold text-4xl flex items-center justify-center">
        {die}
      </div>
      <p className="text-sm text-slate-600">Current Turn Pool: <strong className="font-mono text-slate-900">{turnPts}</strong></p>
      {over ? (
        <button type="button" onClick={reset} className="w-full py-3 bg-slate-900 text-white rounded-xl font-semibold cursor-pointer">
          {pTotal >= 100 ? 'You Won! Play Again' : 'Bot Won! Play Again'}
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 w-full">
          <button type="button" onClick={roll} className="py-3 bg-slate-900 text-white rounded-xl font-semibold cursor-pointer">Roll</button>
          <button type="button" onClick={hold} className="py-3 bg-amber-400 text-slate-950 rounded-xl font-semibold cursor-pointer">Hold (+{turnPts})</button>
        </div>
      )}
    </div>
  );
};

// 72: Farkle
export const FarkleGame: React.FC<GameProps> = ({ onScore }) => {
  const [dice, setDice] = useState<number[]>([1, 5, 2, 3, 4, 6]);
  const [turnScore, setTurnScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [msg, setMsg] = useState('Roll 6 dice to score 1s (100), 5s (50), and Triples.');

  const scoreRoll = (d: number[]) => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    d.forEach((v) => counts[v]++);
    let pts = 0;
    for (let v = 1; v <= 6; v++) {
      if (counts[v] >= 3) {
        pts += v === 1 ? 1000 : v * 100;
        counts[v] -= 3;
      }
    }
    pts += counts[1] * 100 + counts[5] * 50;
    return pts;
  };

  const roll = () => {
    const next = Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 6));
    setDice(next);
    const pts = scoreRoll(next);
    if (pts === 0) {
      setTurnScore(0);
      setMsg('Farkle! No scoring dice.');
      playSound('lose');
    } else {
      setTurnScore((t) => t + pts);
      setMsg(`Scored +${pts} this roll! Bank or press on.`);
      playSound('score');
    }
  };

  const bank = () => {
    if (turnScore === 0) return;
    const nt = total + turnScore;
    setTotal(nt);
    onScore(nt);
    setTurnScore(0);
    setMsg(`Banked! Total score: ${nt}`);
    playSound('win');
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Total: <strong className="font-mono">{total}</strong></span>
        <span>Turn Pool: <strong className="font-mono text-amber-600">{turnScore}</strong></span>
      </div>
      <div className="flex gap-2">
        {dice.map((d, i) => (
          <div key={i} className="w-11 h-11 rounded-xl bg-slate-900 text-white font-mono font-bold text-xl flex items-center justify-center">
            {d}
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-600 text-center">{msg}</p>
      <div className="grid grid-cols-2 gap-3 w-full">
        <button type="button" onClick={roll} className="py-3 bg-slate-900 text-white rounded-xl font-semibold cursor-pointer">Roll Dice</button>
        <button type="button" onClick={bank} className="py-3 bg-amber-400 text-slate-950 rounded-xl font-semibold cursor-pointer">Bank (+{turnScore})</button>
      </div>
    </div>
  );
};

// 73: Liar's Dice
export const LiarsDiceGame: React.FC<GameProps> = ({ onScore }) => {
  const [myDice, setMyDice] = useState<number[]>([]);
  const [botDice, setBotDice] = useState<number[]>([]);
  const [bidQty, setBidQty] = useState(2);
  const [bidFace, setBidFace] = useState(3);
  const [wins, setWins] = useState(0);
  const [revealed, setRevealed] = useState<string | null>(null);

  const rollRound = useCallback(() => {
    setMyDice(Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6)));
    setBotDice(Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6)));
    setBidQty(2);
    setBidFace(3);
    setRevealed(null);
  }, []);

  useEffect(() => {
    rollRound();
  }, [rollRound]);

  const raiseBid = () => {
    if (revealed) return;
    const nextQty = bidQty + 1;
    // Bot either calls liar if bid is unlikely or raises
    if (nextQty >= 5 && Math.random() < 0.65) {
      const actual = [...myDice, ...botDice].filter((d) => d === bidFace).length;
      const playerLost = actual < nextQty;
      if (!playerLost) {
        const nw = wins + 1;
        setWins(nw);
        onScore(nw);
        playSound('win');
      } else {
        playSound('lose');
      }
      setRevealed(`Bot called Liar! Actual ${bidFace}s on table: ${actual}. ${playerLost ? 'Bot wins round!' : 'You win round!'}`);
    } else {
      setBidQty(nextQty + 1);
      setBidFace(1 + Math.floor(Math.random() * 6));
      playSound('move');
    }
  };

  const callLiar = () => {
    if (revealed) return;
    const actual = [...myDice, ...botDice].filter((d) => d === bidFace).length;
    const botBluffed = actual < bidQty;
    if (botBluffed) {
      const nw = wins + 1;
      setWins(nw);
      onScore(nw);
      playSound('win');
    } else {
      playSound('lose');
    }
    setRevealed(`You called Liar on ${bidQty}×[${bidFace}]! Actual count: ${actual}. ${botBluffed ? 'You caught the bluff!' : 'Bid was true — Bot wins!'}`);
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-4">
      <div className="w-full flex justify-between text-sm">
        <span>Wins: <strong className="font-mono">{wins}</strong></span>
        <span>8 Dice on Table</span>
      </div>

      <div>
        <div className="text-xs text-slate-500 text-center mb-1">Your Hidden Dice</div>
        <div className="flex gap-2">
          {myDice.map((d, i) => (
            <div key={i} className="w-11 h-11 rounded-xl bg-slate-900 text-white font-mono font-bold text-lg flex items-center justify-center">{d}</div>
          ))}
        </div>
      </div>

      <div className="text-sm font-medium bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 w-full text-center">
        Current Table Bid: <strong className="font-mono">{bidQty} × [{bidFace}]</strong>
      </div>

      {revealed ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-slate-700">{revealed}</p>
          <button type="button" onClick={rollRound} className="px-5 py-2 bg-slate-900 text-white rounded-xl text-sm cursor-pointer">Next Round</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 w-full">
          <button type="button" onClick={raiseBid} className="py-3 bg-slate-900 text-white rounded-xl text-sm font-semibold cursor-pointer">Raise Bid</button>
          <button type="button" onClick={callLiar} className="py-3 bg-rose-600 text-white rounded-xl text-sm font-semibold cursor-pointer">Call Liar</button>
        </div>
      )}
    </div>
  );
};

// 74: Street Craps
export const CrapsGame: React.FC<GameProps> = ({ onScore }) => {
  const [bank, setBank] = useState(500);
  const [betType, setBetType] = useState<'pass' | 'dont'>('pass');
  const [point, setPoint] = useState<number | null>(null);
  const [dice, setDice] = useState<[number, number]>([3, 4]);
  const [msg, setMsg] = useState('Come-out roll: 7 or 11 wins Pass ($25 wager).');

  const roll = () => {
    if (bank < 25) return;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const sum = d1 + d2;
    setDice([d1, d2]);

    if (point === null) {
      if (sum === 7 || sum === 11) {
        const win = betType === 'pass';
        const nextBank = bank + (win ? 25 : -25);
        setBank(nextBank);
        onScore(nextBank);
        setMsg(`Rolled ${sum}! ${win ? 'Won +$25' : 'Lost -$25'}.`);
        playSound(win ? 'win' : 'lose');
      } else if (sum === 2 || sum === 3 || sum === 12) {
        const win = betType === 'dont' && sum !== 12;
        const nextBank = sum === 12 && betType === 'dont' ? bank : bank + (win ? 25 : -25);
        setBank(nextBank);
        onScore(nextBank);
        setMsg(`Craps ${sum}! ${win ? 'Don’t Pass wins +$25' : sum === 12 ? '12 Push / Craps' : 'Pass loses -$25'}.`);
        playSound(win ? 'win' : 'lose');
      } else {
        setPoint(sum);
        setMsg(`Point is ${sum}. Roll ${sum} before 7!`);
        playSound('click');
      }
    } else {
      if (sum === point) {
        const win = betType === 'pass';
        const nextBank = bank + (win ? 25 : -25);
        setBank(nextBank);
        onScore(nextBank);
        setPoint(null);
        setMsg(`Hit Point ${sum}! ${win ? 'Won +$25' : 'Lost -$25'}.`);
        playSound(win ? 'win' : 'lose');
      } else if (sum === 7) {
        const win = betType === 'dont';
        const nextBank = bank + (win ? 25 : -25);
        setBank(nextBank);
        onScore(nextBank);
        setPoint(null);
        setMsg(`Seven Out! ${win ? 'Don’t Pass wins +$25' : 'Lost -$25'}.`);
        playSound(win ? 'win' : 'lose');
      } else {
        setMsg(`Rolled ${sum} — Point remains ${point}.`);
        playSound('move');
      }
    }
  };

  return (
    <div className="w-full max-w-md bg-[#0F5132] text-white rounded-2xl p-6 border-4 border-[#3E2723] flex flex-col items-center gap-5">
      <div className="w-full flex justify-between text-sm">
        <span>Bank: <strong className="font-mono text-amber-300">${bank}</strong></span>
        <span>Point: <strong className="font-mono">{point ?? 'OFF'}</strong></span>
      </div>
      <div className="flex gap-4">
        {dice.map((d, i) => (
          <div key={i} className="w-16 h-16 rounded-2xl bg-white text-slate-900 font-mono font-bold text-3xl flex items-center justify-center">
            {d}
          </div>
        ))}
      </div>
      <p className="text-sm text-amber-100 text-center">{msg}</p>
      <div className="grid grid-cols-2 gap-2 w-full">
        <button type="button" disabled={point !== null} onClick={() => setBetType('pass')} className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${betType === 'pass' ? 'bg-amber-400 text-slate-950' : 'bg-emerald-900'}`}>Pass Line</button>
        <button type="button" disabled={point !== null} onClick={() => setBetType('dont')} className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${betType === 'dont' ? 'bg-amber-400 text-slate-950' : 'bg-emerald-900'}`}>Don’t Pass</button>
      </div>
      <button type="button" onClick={roll} className="w-full py-3 bg-white text-slate-900 font-semibold rounded-xl cursor-pointer">
        Roll Dice ($25)
      </button>
    </div>
  );
};
