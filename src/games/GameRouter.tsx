import React from 'react';
import { GameProps } from './types';
import {
  AsteroidsGame,
  BalloonBlitzGame,
  BreakoutGame,
  CopterRescueGame,
  FlappyGame,
  FroggerGame,
  FruitSliceGame,
  InvadersGame,
  MeteorDodgeGame,
  PacMazeGame,
  PongGame,
  RunnerGame,
  SnakeGame,
  TargetRangeGame,
  WhackAMoleGame,
} from './ArcadeCanvasGames';
import {
  FloodFillGame,
  Game2048,
  HanoiGame,
  LightsOutGame,
  MinesweeperGame,
  NonogramGame,
  PegSolitaireGame,
  PipeConnectGame,
  SameGameBurst,
  SlidingPuzzleGame,
  SokobanGame,
  SudokuGame,
  TetrisGame,
} from './PuzzleLogicGames';
import {
  BattleshipGame,
  CheckersGame,
  ChessGame,
  ConnectGame,
  DotsBoxesGame,
  FoxHoundsGame,
  HexGame,
  KingdomReignGame,
  MancalaGame,
  MastermindGame,
  MorrisGame,
  NimGame,
  ReversiGame,
  TicTacToeGame,
  TrenchDefenseGame,
} from './BoardStrategyGames';
import {
  BaccaratGame,
  BlackjackGame,
  CrapsGame,
  CrazyEightsGame,
  FarkleGame,
  FreeCellGame,
  HighLowGame,
  KlondikeGame,
  LiarsDiceGame,
  PigDiceGame,
  TriPeaksGame,
  VideoPokerGame,
  WarCardGame,
  YahtzeeGame,
} from './CardDiceGames';
import {
  AnagramHuntGame,
  HangmanGame,
  MorseTrainerGame,
  OddOneOutGame,
  RhymeChainGame,
  TriviaQuizGame,
  TypingSprintGame,
  WordScrambleGame,
  WordSearchGame,
  WordleGame,
} from './WordTriviaGames';
import {
  AimGridGame,
  BinaryDecoderGame,
  ChimpTestGame,
  MathBlitzGame,
  MemoryMatchGame,
  Point24Game,
  ReactionTimeGame,
  SimonGame,
  StroopTrapGame,
  VisualPatternGame,
} from './ReflexMathGames';

export const GameRouter: React.FC<GameProps> = (props) => {
  switch (props.game.engine) {
    // Arcade
    case 'snake': return <SnakeGame {...props} />;
    case 'breakout': return <BreakoutGame {...props} />;
    case 'pong': return <PongGame {...props} />;
    case 'flappy': return <FlappyGame {...props} />;
    case 'asteroids': return <AsteroidsGame {...props} />;
    case 'invaders': return <InvadersGame {...props} />;
    case 'dodge': return <MeteorDodgeGame {...props} />;
    case 'runner': return <RunnerGame {...props} />;
    case 'frogger': return <FroggerGame {...props} />;
    case 'pacmaze': return <PacMazeGame {...props} />;
    case 'whack': return <WhackAMoleGame {...props} />;
    case 'slice': return <FruitSliceGame {...props} />;
    case 'balloon': return <BalloonBlitzGame {...props} />;
    case 'target': return <TargetRangeGame {...props} />;
    case 'copter': return <CopterRescueGame {...props} />;
    // Puzzle
    case 'game2048': return <Game2048 {...props} />;
    case 'tetris': return <TetrisGame {...props} />;
    case 'minesweeper': return <MinesweeperGame {...props} />;
    case 'sudoku': return <SudokuGame {...props} />;
    case 'sliding': return <SlidingPuzzleGame {...props} />;
    case 'lightsout': return <LightsOutGame {...props} />;
    case 'nonogram': return <NonogramGame {...props} />;
    case 'hanoi': return <HanoiGame {...props} />;
    case 'sokoban': return <SokobanGame {...props} />;
    case 'pipes': return <PipeConnectGame {...props} />;
    case 'flood': return <FloodFillGame {...props} />;
    case 'samegame': return <SameGameBurst {...props} />;
    case 'pegsolitaire': return <PegSolitaireGame {...props} />;
    // Board
    case 'tictactoe': return <TicTacToeGame {...props} />;
    case 'connect': return <ConnectGame {...props} />;
    case 'reversi': return <ReversiGame {...props} />;
    case 'checkers': return <CheckersGame {...props} />;
    case 'chess': return <ChessGame {...props} />;
    case 'nim': return <NimGame {...props} />;
    case 'mancala': return <MancalaGame {...props} />;
    case 'battleship': return <BattleshipGame {...props} />;
    case 'mastermind': return <MastermindGame {...props} />;
    case 'dotsboxes': return <DotsBoxesGame {...props} />;
    case 'hex': return <HexGame {...props} />;
    case 'foxhounds': return <FoxHoundsGame {...props} />;
    case 'morris': return <MorrisGame {...props} />;
    case 'trench': return <TrenchDefenseGame {...props} />;
    case 'kingdom': return <KingdomReignGame {...props} />;
    // Cards & Dice
    case 'blackjack': return <BlackjackGame {...props} />;
    case 'highlow': return <HighLowGame {...props} />;
    case 'klondike': return <KlondikeGame {...props} />;
    case 'freecell': return <FreeCellGame {...props} />;
    case 'tripeaks': return <TriPeaksGame {...props} />;
    case 'war': return <WarCardGame {...props} />;
    case 'crazyeights': return <CrazyEightsGame {...props} />;
    case 'videopoker': return <VideoPokerGame {...props} />;
    case 'baccarat': return <BaccaratGame {...props} />;
    case 'yahtzee': return <YahtzeeGame {...props} />;
    case 'pig': return <PigDiceGame {...props} />;
    case 'farkle': return <FarkleGame {...props} />;
    case 'liarsdice': return <LiarsDiceGame {...props} />;
    case 'craps': return <CrapsGame {...props} />;
    // Word & Trivia
    case 'wordle': return <WordleGame {...props} />;
    case 'hangman': return <HangmanGame {...props} />;
    case 'scramble': return <WordScrambleGame {...props} />;
    case 'wordsearch': return <WordSearchGame {...props} />;
    case 'typing': return <TypingSprintGame {...props} />;
    case 'morse': return <MorseTrainerGame {...props} />;
    case 'anagram': return <AnagramHuntGame {...props} />;
    case 'trivia': return <TriviaQuizGame {...props} />;
    case 'oddone': return <OddOneOutGame {...props} />;
    case 'rhyme': return <RhymeChainGame {...props} />;
    // Reflex & Math
    case 'memory': return <MemoryMatchGame {...props} />;
    case 'simon': return <SimonGame {...props} />;
    case 'chimp': return <ChimpTestGame {...props} />;
    case 'pattern': return <VisualPatternGame {...props} />;
    case 'reaction': return <ReactionTimeGame {...props} />;
    case 'mathblitz': return <MathBlitzGame {...props} />;
    case 'point24': return <Point24Game {...props} />;
    case 'binary': return <BinaryDecoderGame {...props} />;
    case 'stroop': return <StroopTrapGame {...props} />;
    case 'aimgrid': return <AimGridGame {...props} />;
  }
};
