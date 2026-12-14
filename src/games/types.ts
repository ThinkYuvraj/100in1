import { GameDef } from '../data/gamesCatalog';

export interface GameProps {
  game: GameDef;
  bestScore?: number;
  onScore: (score: number, lowerIsBetter?: boolean) => void;
}
