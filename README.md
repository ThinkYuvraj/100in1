# Centurion 100 — 100-in-1 Games

A curated 100-in-1 arcade, puzzle, board, card, word, and reflex game
collection that runs entirely in the browser, with local high-score tracking.

## What's inside

Games are grouped by category under `src/games/`:

- **Arcade** — canvas arcade games (`ArcadeCanvasGames.tsx`)
- **Board & strategy** (`BoardStrategyGames.tsx`)
- **Card & dice** (`CardDiceGames.tsx`)
- **Puzzle & logic** (`PuzzleLogicGames.tsx`)
- **Reflex & math** (`ReflexMathGames.tsx`)
- **Word & trivia** (`WordTriviaGames.tsx`)

All games share a common shell (`GameShell.tsx`) and router
(`GameRouter.tsx`), and the catalog of 100 games lives in
`src/data/gamesCatalog.ts`.

## Tech stack

- React 19 + TypeScript + Vite
- Tailwind CSS 4
- Motion (animations) and Lucide (icons)
- Google Gemini API (`@google/genai`) for AI-assisted features
- Express + dotenv for server-side pieces

## Getting started

```bash
npm install
cp .env.example .env   # then fill in your values
npm run dev            # Vite dev server on http://localhost:3000
```

### Environment variables

See `.env.example`:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini API key (injected automatically in AI Studio) |
| `APP_URL` | URL where the app is hosted, used for self-referential links and API endpoints |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server (port 3000) |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Type-check with `tsc --noEmit` |
| `npm run clean` | Remove `dist/` and `server.js` |

## Project structure

```
src/
  App.tsx          # App entry / game picker
  games/           # Game categories, shell, and router
  data/            # gamesCatalog.ts — the 100-game catalog
  utils/           # Shared helpers
  assets/          # Static assets
index.html         # Page shell + fonts
metadata.json      # App metadata (name, description, capabilities)
```
