import sudoku from "../../public/sudoku.png";
import plinko from "../../public/plinko.png";
import snake from "../../public/snake.png";
import minesweeper from "../../public/minesweeper.png";
import memorymatch from "../../public/memory-match.png";
import tictactoe from "../../public/tic-tac-toe.png";
import type { StaticImageData } from "next/image";

export type GameType =
  | "plinko"
  | "sudoku"
  | "tictactoe"
  | "snake"
  | "memory"
  | "minesweeper";

export type GamePayout = string | { amount: number | string; before?: string; after?: string };

export interface GameMeta {
  /** URL slug under /arcade/<slug> */
  id: GameType;
  name: string;
  image: StaticImageData;
  tagline: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard";
  /** Cost per turn or drop in arcade credits. */
  costPerTurn: number;
  /** Accent color (hex) used across cards, badges and glows. */
  accent: string;
  /** Payout or free-entry label shown on game cards. */
  payout: GamePayout;
  solveReward?: number;
}

/**
 * Solid borderless pills for difficulty badges — colour-coded per level
 * (Easy = emerald, Medium = amber, Hard = red), rendered rounded-full.
 */
export const DIFFICULTY_STYLES: Record<GameMeta["difficulty"], string> = {
  Hard:   "bg-rose-500/15 text-rose-300 border border-rose-500/30",
  Medium: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  Easy:   "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
};

export const SNAKE_APPLE_PAYOUT = 0.25;

/**
 * Single source of truth for the six arcade games.
 * The landing page, arcade hub, /arcade/[game] router and GameNav all read
 * from this registry so slugs, names and accent colors stay in sync.
 */
export const GAMES: Record<GameType, GameMeta> = {
  plinko: {
    id: "plinko",
    name: "Plinko",
    image: plinko,
    tagline: "Drop. Bounce. Multiply.",
    description: "Drop the ball through neon pegs, watch it bounce, and land in the 10x jackpot slot.",
    difficulty: "Hard",
    costPerTurn: 1,
    accent: "#00ff88",
    payout: "Up to 10x",
  },
  sudoku: {
    id: "sudoku",
    name: "Sudoku",
    image: sudoku,
    tagline: "The classic 9x9 puzzle",
    description: "Fill the 9x9 grid with pure logic. No guessing, no math, just focus.",
    difficulty: "Medium",
    costPerTurn: 1,
    accent: "#39d98a",
    payout: { amount: 5, before: "Solve = +" },
    solveReward: 5,
  },
  tictactoe: {
    id: "tictactoe",
    name: "Tic-Tac-Toe",
    image: tictactoe,
    tagline: "Beat the bot, take the pot",
    description: "Outsmart a sharp AI to land three in a row. Win for 2x, draw for a full refund.",
    difficulty: "Easy",
    costPerTurn: 1,
    accent: "#00ff88",
    payout: "2x per win",
  },
  snake: {
    id: "snake",
    name: "Snake",
    image: snake,
    tagline: "Eat, grow, survive",
    description: "Eat apples, grow longer, and avoid crashing. Every apple pays, so survive as long as you can.",
    difficulty: "Medium",
    costPerTurn: 1,
    accent: "#82f5b0",
    payout: { amount: SNAKE_APPLE_PAYOUT.toFixed(2), after: " / apple" },
  },
  memory: {
    id: "memory",
    name: "Memory Match",
    image: memorymatch,
    tagline: "Flip. Remember. Win.",
    description: "Flip cards and match every neon pair in the fewest moves.",
    difficulty: "Easy",
    costPerTurn: 0,
    accent: "#48d9a0",
    payout: "Free",
  },
  minesweeper: {
    id: "minesweeper",
    name: "Minesweeper",
    image: minesweeper,
    tagline: "Gems or boom?",
    description: "Uncover gems, dodge hidden mines, and cash out whenever you like. Greed gets you blown up.",
    difficulty: "Hard",
    costPerTurn: 1,
    accent: "#1fca79",
    payout: "Cash out anytime",
  },
};

export const GAME_ORDER: GameType[] = [
  "plinko",
  "snake",
  "memory",
  "minesweeper",
  "sudoku",
  "tictactoe",
];

export function isGameType(value: string): value is GameType {
  return Object.prototype.hasOwnProperty.call(GAMES, value);
}
