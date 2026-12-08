import type { GameRunStatus, Prisma } from '@prisma/client';
import { InvalidMove, type State } from './rules';

type Tx = Prisma.TransactionClient;
type OwnerFilter = { userId: string; id?: string; requestId?: string };
type StoredRound = {
  id: string;
  rulesVersion: number;
  status: GameRunStatus;
  sequence: number;
  lastKey: string;
  state: unknown;
  view: Prisma.JsonValue;
  payoutUnits: bigint | null;
};

interface RoundTable {
  findUnique(args: { where: { id: string; userId: string } | { userId_requestId: { userId: string; requestId: string } }; select: Record<keyof StoredRound, true> }): PromiseLike<StoredRound | null>;
  updateMany(args: {
    where: OwnerFilter & { status: GameRunStatus };
    data: { status: GameRunStatus; endedAt: Date };
  }): PromiseLike<{ count: number }>;
  create(args: { data: Record<string, unknown>; select: { id: true } }): PromiseLike<{ id: string }>;
  update(args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
    select: { id: true };
  }): PromiseLike<{ id: string }>;
}

/**
 * The ONE place a game is registered. The key is the `game` slug the client sends and the
 * value stored in WalletEntry.roundGame. A new game = new model in schema.prisma + one line here.
 */
const ROUND_TABLES = {
  plinko: (tx: Tx) => tx.plinkoRound,
  sudoku: (tx: Tx) => tx.sudokuRound,
  tictactoe: (tx: Tx) => tx.ticTacToeRound,
  snake: (tx: Tx) => tx.snakeRound,
  memory: (tx: Tx) => tx.memoryMatchRound,
  minesweeper: (tx: Tx) => tx.minesweeperRound,
} as const;

export function roundTable(tx: Tx, game: string): RoundTable {
  if (!Object.prototype.hasOwnProperty.call(ROUND_TABLES, game)) throw new InvalidMove('Unknown game.');
  return ROUND_TABLES[game as keyof typeof ROUND_TABLES](tx) as unknown as RoundTable;
}

type RoundChange = {
  sequence: number;
  lastKey: string;
  view: Prisma.InputJsonValue;
  status: GameRunStatus;
  endedAt: Date | null;
  payoutUnits: bigint;
  settledAt: Date | null;
  /** Only set when the round is created. */
  betUnits?: bigint;
};

export async function saveRound(tx: Tx, game: string, id: string | undefined,
  owner: { userId: string; requestId: string }, change: RoundChange, state: State,
  expectedSequence?: number) {
  const table = roundTable(tx, game);
  const data = { ...change, state };
  if (!id) {
    return table.create({ data: { ...owner, rulesVersion: 1, ...data }, select: { id: true } });
  }
  // Updates only apply if nobody advanced the round since we read it (optimistic lock).
  return table.update({
    where: { id, userId: owner.userId, status: 'IN_PROGRESS', sequence: expectedSequence },
    data,
    select: { id: true },
  });
}
