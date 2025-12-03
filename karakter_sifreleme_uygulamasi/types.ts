export interface Character {
  id: string;
  name: string;
  imageUrl: string;
}

export enum GameView {
  MENU = 'MENU',
  GAME = 'GAME',
  CREATE_CHARACTER = 'CREATE_CHARACTER',
  CHARACTER_LIST = 'CHARACTER_LIST',
}

export interface PuzzleRound {
  symbols: string[];
  values: number[]; // Index corresponds to symbols
  clues: { symbols: string[]; sum?: number }[]; // In this game logic, we show mapped numbers directly as clues usually, but prompts said "A B C -> 4 8 5" format
  questionSequence: string[];
  options: string[]; // "4 8 5", "5 4 8" etc.
  correctOptionIndex: number;
}

export interface GameState {
  score: number;
  currentRound: number;
  history: PuzzleRound[];
}