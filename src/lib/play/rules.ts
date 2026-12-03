import { randomInt } from 'node:crypto';
import {
  generatePuzzle,
  DIFFICULTY_TIME_LIMITS,
  type Difficulty,
} from '@/components/sudoku/sudokuLogic';
import { checkWinner, getBestMove } from './tictactoe';
import { DROP_BET, MULTIPLIERS, generatePath, pickSlotIndex } from '@/engine/plinkoEngine';

export class InvalidMove extends Error {}
export function requireMove(ok: unknown): asserts ok {
  if (!ok) throw new InvalidMove('Invalid game move.');
}
function index(value: unknown, limit: number): number {
  requireMove(typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < limit);
  return value;
}
function shuffled(values: number[]) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
function food(snake: number[]) {
  const occupied = new Set(snake);
  const free = Array.from({ length: 400 }, (_, i) => i).filter((i) => !occupied.has(i));
  return free.length ? free[randomInt(free.length)] : -1;
}
export function start(game: string, input: Record<string, unknown>) {
  let cost = 100;
  let payout = 0;
  let done = false;
  let state;
  let view: Record<string, unknown> = {};
  switch (game) {
    case 'minesweeper': {
      const bet = index(input.bet, input.mode === 'advanced' ? 21 : 9);
      requireMove(bet > 0);
      cost = bet * 100;
      state = {
        mines: shuffled(Array.from({ length: 25 }, (_, i) => i)).slice(0, 5),
        seen: [] as number[],
        cost,
      };
      break;
    }
    case 'memory':
      state = {
        cards: shuffled(Array.from({ length: 16 }, (_, i) => i % 8)),
        matched: [] as number[],
        first: -1,
        moves: 0,
      };
      break;
    case 'tictactoe':
      requireMove(input.mode === 'ai' || input.mode === 'pvp');
      cost = input.mode === 'pvp' ? 0 : 100;
      state = { board: Array<null | 'X' | 'O'>(9).fill(null), mode: input.mode, turn: 'X' };
      break;
    case 'sudoku': {
      requireMove(['easy', 'medium', 'hard'].includes(String(input.difficulty)));
      const difficulty = input.difficulty as Difficulty;
      const { puzzle, solution } = generatePuzzle(difficulty);
      state = {
        puzzle,
        solution,
        board: puzzle.map((row) => [...row]),
        history: [] as { row: number; col: number; old: number | null; errors: number }[],
        errors: 0,
        pausedAt: 0,
        expires: Date.now() + DIFFICULTY_TIME_LIMITS[difficulty] * 1000,
      };
      view = { puzzle };
      break;
    }
    case 'snake': {
      const snake = [210];
      state = { snake, food: food(snake), dir: 'RIGHT', steps: 0, born: Date.now() };
      view = { food: state.food };
      break;
    }
    case 'plinko': {
      cost = Math.round(DROP_BET * 100);
      const slotIndex = pickSlotIndex();
      const multiplier = MULTIPLIERS[slotIndex];
      payout = Math.round(cost * multiplier);
      state = { slotIndex, multiplier, path: generatePath(slotIndex) };
      view = { ...state, bet: DROP_BET, payout: payout / 100 };
      done = true;
      break;
    }
    default:
      throw new InvalidMove('Unknown game.');
  }
  return { state, view, cost, payout, done };
}
export type State = NonNullable<ReturnType<typeof start>['state']>;
export function move(state: State, input: Record<string, unknown>) {
  let done = false;
  let payout = 0;
  let view: Record<string, unknown> = {};
  if ('mines' in state && state.mines) {
    if (input.cashOut === true) done = true;
    else {
      const cell = index(input.cell, 25);
      requireMove(!state.seen.includes(cell));
      if (state.mines.includes(cell))
        return { state, done: true, payout, view: { mine: true, mines: state.mines } };
      state.seen.push(cell);
      done = state.seen.length === 20;
    }
    if (done) {
      payout = (state.seen.length * state.cost) / 5;
      view = { mines: state.mines };
    }
  } else if ('cards' in state && state.cards) {
    const card = index(input.card, 16);
    requireMove(card !== state.first && !state.matched.includes(card));
    view = { symbol: state.cards[card] };
    if (state.first < 0) state.first = card;
    else {
      state.moves++;
      if (state.cards[state.first] === state.cards[card]) state.matched.push(state.first, card);
      state.first = -1;
      done = state.matched.length === 16;
      if (done) payout = state.moves === 8 ? 700 : 200;
    }
  } else if ('turn' in state && state.turn && state.mode) {
    const cell = index(input.cell, 9);
    requireMove(state.board[cell] === null);
    state.board[cell] = state.turn === 'X' ? 'X' : 'O';
    if (state.mode === 'ai' && !checkWinner(state.board) && state.board.includes(null))
      state.board[getBestMove([...state.board])] = 'O';
    state.turn = state.turn === 'X' && state.mode === 'pvp' ? 'O' : 'X';
    const winner = checkWinner(state.board);
    done = Boolean(winner) || !state.board.includes(null);
    if (done && state.mode === 'ai') payout = winner === 'X' ? 200 : winner ? 0 : 100;
    view = { board: state.board };
  } else if ('solution' in state && state.solution) {
    if (input.pause === false && state.pausedAt) {
      state.expires += Date.now() - state.pausedAt;
      state.pausedAt = 0;
    } else {
      requireMove(!state.pausedAt && Date.now() <= state.expires);
      if (input.pause === true) state.pausedAt = Date.now();
      else if (input.undo === true) {
        const last = state.history.pop();
        requireMove(last);
        state.board[last.row][last.col] = last.old;
        state.errors = last.errors;
      } else {
        const row = index(input.row, 9),
          col = index(input.col, 9);
        const value = input.value === null ? null : index(input.value, 10);
        requireMove(
          value !== 0 && state.puzzle[row][col] === null && state.board[row][col] !== value,
        );
        state.history.push({ row, col, old: state.board[row][col], errors: state.errors });
        state.history = state.history.slice(-256);
        state.board[row][col] = value;
        const correct = value === state.solution[row][col];
        if (value !== null && !correct) state.errors++;
        const solved =
          correct &&
          state.solution.every((line, i) => line.every((v, j) => state.board[i][j] === v));
        done = solved || state.errors >= 3;
        payout = solved ? 500 : 0;
        view = { correct, solved, errors: state.errors };
      }
    }
  } else if ('snake' in state && state.snake) {
    const dirs = input.directions;
    requireMove(Array.isArray(dirs) && dirs.length > 0 && dirs.length <= 512);
    for (const [i, dir] of dirs.entries()) {
      requireMove(['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(dir));
      const opposite: Record<string, string> = {
        UP: 'DOWN',
        DOWN: 'UP',
        LEFT: 'RIGHT',
        RIGHT: 'LEFT',
      };
      requireMove(dir !== opposite[state.dir] || state.snake.length === 1);
      state.dir = dir;
      const head = state.snake[0];
      const x = (head % 20) + Number(dir === 'RIGHT') - Number(dir === 'LEFT');
      const y = Math.floor(head / 20) + Number(dir === 'DOWN') - Number(dir === 'UP');
      const next = y * 20 + x;
      state.steps++;
      requireMove(state.steps * 50 <= Date.now() - state.born + 150);
      if (x < 0 || x >= 20 || y < 0 || y >= 20 || state.snake.includes(next)) {
        requireMove(i === dirs.length - 1);
        done = true;
        break;
      }
      state.snake.unshift(next);
      if (next === state.food) {
        requireMove(i === dirs.length - 1);
        payout = 25;
        state.food = food(state.snake);
        done = state.food < 0;
      } else state.snake.pop();
    }
    view = { food: state.food };
  } else throw new InvalidMove('Round already finished.');
  return { state, view, done, payout };
}
