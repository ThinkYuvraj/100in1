import React from 'react';
import { ArrowLeft, Heart, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GameDef } from '../data/gamesCatalog';

interface GameShellProps {
  game: GameDef;
  bestScore?: number;
  currentScore?: string | number;
  statusText?: string;
  isFavorite: boolean;
  isMuted: boolean;
  onToggleFavorite: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onBack: () => void;
  children: React.ReactNode;
}

export const GameShell: React.FC<GameShellProps> = ({
  game,
  bestScore,
  currentScore,
  statusText,
  isFavorite,
  isMuted,
  onToggleFavorite,
  onToggleMute,
  onRestart,
  onBack,
  children,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Library</span>
            </button>
            <div className="h-5 w-px bg-slate-200 hidden sm:block shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono tabular-nums">#{String(game.number).padStart(3, '0')}</span>
                <span aria-hidden="true">·</span>
                <span>{game.category}</span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate font-display">
                {game.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {currentScore !== undefined && (
              <div className="hidden md:flex items-center gap-4 text-sm text-slate-600 pr-2">
                <span>
                  {game.scoreLabel}:{' '}
                  <strong className="font-mono tabular-nums text-slate-900">{currentScore}</strong>
                </span>
                {bestScore !== undefined && (
                  <span>
                    Best:{' '}
                    <strong className="font-mono tabular-nums text-emerald-700">{bestScore}</strong>
                  </span>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
              className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 border-b border-slate-200 pb-3">
          <p className="max-w-2xl">{game.summary}</p>
          <div className="flex items-center gap-3 font-medium text-slate-700">
            <span>Controls: {game.controls}</span>
            {statusText && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-900">{statusText}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-start">{children}</div>
      </main>
    </div>
  );
};
