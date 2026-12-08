"use client";

import { CreditAmount } from '@/components/ui/CreditAmount';
import { useSavedGame } from '@/hooks/useSavedGame';
import GameStartButton from '@/components/games/GameStartButton';

import { useState, useCallback, useEffect, useRef } from 'react';
import { ResetIcon } from '../../assets/svg/Icons';
import { useGameCurrency } from '../../context/GameCurrencyContext';

type Cell = 'X' | 'O' | null;
type Board = Cell[];
type GameMode = 'pvp' | 'ai';
const GAME_COST = 1;
const AI_THINKING_MS = 1500;
/** Registry payout promise: "2x per win", "Draw = refund". */
const WIN_PAYOUT = 2 * GAME_COST;
const DRAW_REFUND = GAME_COST;

import { WINNING_COMBOS, checkWinner, getBestMove } from '@/lib/play/tictactoe';

export default function TicTacToe() {
  const {signed, send} = useSavedGame('tictactoe');
  const { balance, addBalance, deductBalance } = useGameCurrency();
  const [board, setBoard] = useState<Board>(Array(9).fill(null));
  const [isGameActive, setIsGameActive] = useState(false);
  const [isXTurn, setIsXTurn] = useState(true);
  const [gameMode, setGameMode] = useState<GameMode>('ai');
  const [scores, setScores] = useState({ X: 0, O: 0, draws: 0 });
  const [winLine, setWinLine] = useState<number[] | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const thinkingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (thinkingTimer.current !== null) clearTimeout(thinkingTimer.current);
  }, []);

  const winner = checkWinner(board);
  const isDraw = !winner && board.every(cell => cell !== null);

  const roundInProgress = isGameActive && !winner && !isDraw;
  const canPlay = roundInProgress && !isBusy;

  const findWinLine = useCallback((b: Board): number[] | null => {
    for (const combo of WINNING_COMBOS) {
      const [a, c, d] = combo;
      if (b[a] && b[a] === b[c] && b[a] === b[d]) {
        return combo;
      }
    }
    return null;
  }, []);

  const applyMove = (nextBoard: Board) => {
    setBoard(nextBoard);
    const winningMark = checkWinner(nextBoard);
    if (winningMark) {
      setWinLine(findWinLine(nextBoard));
      setScores(prev => ({ ...prev, [winningMark]: prev[winningMark] + 1 }));
      if (!signed && gameMode === 'ai' && winningMark === 'X') addBalance(WIN_PAYOUT);
    } else if (!nextBoard.includes(null)) {
      setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
      if (!signed && gameMode === 'ai') addBalance(DRAW_REFUND);
    }
    if (gameMode === 'pvp') setIsXTurn(!isXTurn);
    setIsAiThinking(false);
    setIsBusy(false);
  };

  const handleClick = async (index: number) => {
    if (!canPlay || board[index]) return;

    const playerBoard = [...board];
    playerBoard[index] = isXTurn ? 'X' : 'O';
    const waitsForAi = gameMode === 'ai' && !checkWinner(playerBoard) && playerBoard.includes(null);
    const moveStartedAt = performance.now();

    setIsBusy(true);
    if (waitsForAi) {
      setBoard(playerBoard);
      setIsAiThinking(true);
    }

    const nextBoard = signed ? (await send(false, { cell: index }))?.board : playerBoard;
    if (!nextBoard) {
      setBoard(board);
      setIsAiThinking(false);
      setIsBusy(false);
      return;
    }

    if (!waitsForAi) {
      applyMove(nextBoard);
      return;
    }

    thinkingTimer.current = setTimeout(() => {
      thinkingTimer.current = null;
      if (signed) {
        applyMove(nextBoard);
      } else {
        const aiBoard = [...nextBoard];
        aiBoard[getBestMove([...nextBoard])] = 'O';
        applyMove(aiBoard);
      }
    }, Math.max(0, AI_THINKING_MS - (performance.now() - moveStartedAt)));
  };

  const cannotStartRound = isBusy || roundInProgress || (gameMode === 'ai' && balance < GAME_COST);

  const startRound = async () => {
    if (cannotStartRound) return;
    setIsBusy(true);
    const started = signed
      ? await send(true, { mode: gameMode })
      : gameMode === 'pvp' || deductBalance(GAME_COST);
    setIsBusy(false);
    if (!started) return;

    setBoard(Array(9).fill(null));
    setIsXTurn(true);
    setWinLine(null);
    setIsGameActive(true);
  };

  const resetAll = () => {
    setBoard(Array(9).fill(null));
    setIsXTurn(true);
    setWinLine(null);
    setIsGameActive(false);
    setScores({ X: 0, O: 0, draws: 0 });
  };

  const getStatus = () => {
    if (winner) {
      // The bot winning pays nothing; every other win pays 2x.
      const paid = gameMode === 'ai' && winner === 'X';
      return <>{winner} Wins! 🎉{paid && <> +<CreditAmount amount={WIN_PAYOUT} /></>}</>;
    }
    if (isDraw) return <>It's a Draw!{gameMode === 'ai' && <> <CreditAmount amount={DRAW_REFUND} /> refunded</>}</>;
    if (gameMode === 'ai') {
      return isAiThinking ? "AI is thinking…" : "Your Turn (X)";
    }
    return `${isXTurn ? "X" : "O"}'s Turn`;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-2 sm:px-4 py-4 sm:py-8">
      <div className="p-4 sm:p-6 max-w-md w-full lg:max-w-5xl lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6">
        <div className="lg:col-start-1 lg:row-start-1">
          <div className="flex gap-2 mb-10 justify-center">
            <button
              disabled={isBusy}
              onClick={() => { setGameMode('ai'); resetAll(); }}
              className={`inline-flex hover:bg-dark-surface cursor-pointer items-center min-h-11 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                gameMode === 'ai' ? 'bg-cyan-500 hover:bg-cyan-500! text-black' : ' text-gray-400'
              }`}
            >
               vs AI
            </button>
            <button
              disabled={isBusy}
              onClick={() => { setGameMode('pvp'); resetAll(); }}
              className={`inline-flex hover:bg-dark-surface cursor-pointer items-center min-h-11 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                gameMode === 'pvp' ? 'bg-cyan-500 hover:bg-cyan-500! text-black' : ' text-gray-400'
              }`}
            >
               vs Player
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6">
            <div className="bg-dark-surface rounded-lg sm:rounded-xl p-2 sm:p-3 text-center border border-green-500/20">
              <p className="text-green-400 font-bold text-sm sm:text-lg">X</p>
              <p className="text-white font-bold text-xl sm:text-2xl tabular-nums">{scores.X}</p>
            </div>
            <div className="bg-dark-surface rounded-lg sm:rounded-xl p-2 sm:p-3 text-center border border-gray-500/20">
              <p className="text-gray-400 font-bold text-sm sm:text-lg">Draw</p>
              <p className="text-white font-bold text-xl sm:text-2xl tabular-nums">{scores.draws}</p>
            </div>
            <div className="bg-dark-surface rounded-lg sm:rounded-xl p-2 sm:p-3 text-center border border-cyan-500/20">
              <p className="text-cyan-400 font-bold text-sm sm:text-lg">O</p>
              <p className="text-white font-bold text-xl sm:text-2xl tabular-nums">{scores.O}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <div className="text-center mb-3 sm:mb-4">
            <p role="status" className={`text-base sm:text-lg font-bold ${winner ? 'text-green-400' : isDraw ? 'text-cyan-400' : 'text-white'}`}>
              {getStatus()}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6
           max-w-70 sm:max-w-75 mx-auto lg:mb-0">
            {board.map((cell, index) => {
              const isWinCell = winLine?.includes(index);
              return (
                <button
                  key={index}
                  onClick={() => handleClick(index)}
                  disabled={!canPlay || Boolean(cell)}
                  className={`aspect-square rounded-lg sm:rounded-xl text-3xl sm:text-4xl font-black flex items-center justify-center transition-all duration-200
                    ${canPlay && !cell ? 'hover:bg-green-500/10 cursor-pointer' : 'cursor-default'}
                    ${isWinCell ? 'bg-green-500/20 border-2 border-green-500/50 scale-105' : 'bg-dark-surface border border-green-500/20'}
                  `}
                >
                  {cell && (
                    <span className={`${cell === 'X' ? 'text-green-400' : 'text-cyan-400'} ${isWinCell ? 'animate-pulse-neon' : ''}`}>
                      {cell}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 sm:gap-3 lg:col-start-1 lg:row-start-2 lg:self-start">
          <GameStartButton
            onClick={startRound}
            disabled={cannotStartRound}
            className="w-auto min-w-0 flex-1"
          >
            <ResetIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            {gameMode === 'pvp' ? (isGameActive ? 'New Match' : 'Start Match') : balance >= GAME_COST ? <>New Round (-<CreditAmount amount={GAME_COST} />)</> : 'Not Enough Credits'}
          </GameStartButton>
          <button
            disabled={isBusy}
            onClick={resetAll}
            className="bg-dark-surface border border-cyan-500/30 text-cyan-400 font-semibold py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl hover:bg-cyan-500/10 transition-colors text-sm sm:text-base"
          >
            Reset All
          </button>
        </div>
      </div>
    </div>
  );
}
