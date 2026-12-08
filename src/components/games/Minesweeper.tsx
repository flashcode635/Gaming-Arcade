"use client";

import { CreditAmount } from '@/components/ui/CreditAmount';
import { useSavedGame } from '@/hooks/useSavedGame';
import GameStartButton from '@/components/games/GameStartButton';

import { useState } from 'react';
import { ResetIcon } from '@/assets/svg/Icons';
import { MinesweeperIcon } from '@/assets/svg/GameIcons';
import { useGameCurrency } from '@/context/GameCurrencyContext';
import { BetAmountSlider } from '../ui/betAmtSlider';
import LightBulb from '@/assets/svg/bulb';

type CellState = 'hidden' | 'revealed';
type CellContent = 'gem' | 'mine';

interface Cell {
  state: CellState;
  content: CellContent;
  revealedByPlayer?: boolean;
}

const GRID_SIZE = 5;
const TOTAL_MINES = 5;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const TOTAL_GEMS = TOTAL_CELLS - TOTAL_MINES;

export default function Minesweeper() {
  const {signed, send} = useSavedGame('minesweeper');
  const { balance, addBalance, deductBalance } = useGameCurrency();
  const [grid, setGrid] = useState<Cell[][]>([]);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gemsFound, setGemsFound] = useState(0);
  const [mode, setMode] = useState<'basic' | 'advanced'>('basic');
  const [betAmount, setBetAmount] = useState(1);
  const [currentBet, setCurrentBet] = useState(0);
  const [winnings, setWinnings] = useState(0);
  const [gameResult, setGameResult] = useState<'win' | 'lose' | null>(null);

  const maxBet = mode === 'basic' ? 8 : 20;
  // const rewardPerGem = betAmount / 5;

  const initializeGrid = () => {
    const newGrid: Cell[][] = Array(GRID_SIZE).fill(null).map(() =>
      Array(GRID_SIZE).fill(null).map(() => ({
        state: 'hidden' as CellState,
        content: 'gem' as CellContent
      }))
    );

    let minesPlaced = 0;
    while (minesPlaced < TOTAL_MINES) {
      const row = Math.floor(Math.random() * GRID_SIZE);
      const col = Math.floor(Math.random() * GRID_SIZE);
      if (newGrid[row][col].content !== 'mine') {
        newGrid[row][col].content = 'mine';
        minesPlaced++;
      }
    }

    return newGrid;
  };

  const startGame = async () => {
    if (balance < betAmount) return;
    
    const success = signed ? await send(true,{mode,bet:betAmount}) : deductBalance(betAmount);
    if (!success) return;

    const newGrid = initializeGrid();
    setGrid(newGrid);
    setGameStarted(true);
    setGameOver(false);
    setGemsFound(0);
    setCurrentBet(betAmount);
    setWinnings(0);
    setGameResult(null);
  };

  const revealCell = async (row: number, col: number) => {
    if (!gameStarted || gameOver) return;
    if (grid[row][col].state !== 'hidden') return;

    const newGrid = grid.map(r => r.map(c => ({ ...c })));
    const cell = newGrid[row][col];
    if (signed) {
      const reply = await send(false,{cell:row*GRID_SIZE+col});
      if (!reply) return;
      cell.content = reply.mine ? 'mine' : 'gem';
      if (reply.mines) newGrid.forEach((line,r)=>line.forEach((c,i)=>{c.content=reply.mines!.includes(r*GRID_SIZE+i)?'mine':'gem'}));
    }

    if (cell.content === 'mine') {
      cell.state = 'revealed';
      cell.revealedByPlayer = true;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          newGrid[r][c].state = 'revealed';
        }
      }
      setGrid(newGrid);
      setGameOver(true);
      setGameResult('lose');
      setWinnings(0);
      return;
    }

    cell.state = 'revealed';
    cell.revealedByPlayer = true;
    
    const newGemsFound = gemsFound + 1;
    setGemsFound(newGemsFound);
    
    const currentWinnings = newGemsFound * (currentBet / 5);
    setWinnings(currentWinnings);

    setGrid(newGrid);

    if (newGemsFound === TOTAL_GEMS) {
      const finalWinnings = TOTAL_GEMS * (currentBet / 5);
      setWinnings(finalWinnings);
      setGameOver(true);
      setGameResult('win');
      if (!signed) addBalance(finalWinnings);
    }
  };

  const cashOut = async () => {
    if (!gameStarted || gameOver) return;
    
    const reply = signed ? await send(false,{cashOut:true}) : null;
    if (signed && !reply) return;
    const finalWinnings = gemsFound * (currentBet / 5);
    
    if (finalWinnings > 0) {
      if (!signed) addBalance(finalWinnings);
    }
    
    setWinnings(finalWinnings);
    setGameOver(true);
    setGameResult('win');
    
    const newGrid = grid.map((line,r) => line.map((c,i) => ({ ...c, content:reply?.mines ? (reply.mines.includes(r*5+i) ? 'mine' as const : 'gem' as const) : c.content, state: 'revealed' as CellState })));
    setGrid(newGrid);
  };

  const resetGame = () => {
    setGameStarted(false);
    setGameOver(false);
    setGrid([]);
    setGemsFound(0);
    setCurrentBet(0);
    setWinnings(0);
    setGameResult(null);
  };

  const getCellColor = (cell: Cell) => {
    if (cell.state !== 'revealed') {
      if (gameOver && cell.content === 'gem') {
        return 'bg-yellow-500/20 border border-yellow-500/40';
      }
      return 'bg-dark-surface border border-green-500/20 hover:border-green-500/40';
    }
    
    if (cell.content === 'mine') return 'bg-red-500/30 border border-red-500/50';
    
    if (cell.content === 'gem') {
      if (cell.revealedByPlayer) {
        return 'bg-green-500/20 border border-green-500/40';
      }
      return 'bg-yellow-500/20 border border-yellow-500/40';
    }
    
    return 'bg-dark-surface border border-green-500/20';
  };

  const getCellContent = (cell: Cell) => {
    if (cell.state !== 'revealed') return '';
    if (cell.content === 'mine') return '💣';
    return '💎';
  };

  return (
    <div className="h-fit flex items-start justify-center px-2 sm:px-4 py-4 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 max-w-5xl w-full">
        <div className="lg:w-80 w-full space-y-3 sm:space-y-4 order-2 lg:order-1">
          {/* Balance */}
          {/* <div className="p-3 sm:p-4 rounded-xl bg-dark-card/90 backdrop-blur-sm border border-green-500/30 neon-glow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">Balance</p>
                <p className={`text-2xl sm:text-3xl font-black font-mono ${
                  balance < 10 ? 'text-red-400' : balance < 30 ? 'text-yellow-400' : 'text-green-400'
                }`}>
                  <CreditAmount amount={balance.toFixed(2)} />
                </p>
              </div>
              {gameStarted && (
                <div className="text-right">
                  <p className="text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider">Winnings</p>
                  <p className={`text-lg sm:text-xl font-bold font-mono ${
                    winnings > 0 ? 'text-green-400' : 'text-gray-400'
                  }`}>
                    <CreditAmount amount={winnings.toFixed(2)} />
                  </p>
                </div>
              )}
            </div>
          </div> */}

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <div className="bg-dark-card/90 rounded-lg p-2 sm:p-3 text-center border border-green-500/10">
              <p className="text-gray-500 text-[10px] sm:text-xs">Gems Found</p>
              <p className="text-white font-bold text-base sm:text-lg tabular-nums">{gemsFound}/{TOTAL_GEMS}</p>
            </div>
            <div className="bg-dark-card/90 rounded-lg p-2 sm:p-3 text-center border border-green-500/10">
              <p className="text-gray-500 text-[10px] sm:text-xs">Per Gem</p>
              <p className="text-cyan-400 font-bold text-base sm:text-lg tabular-nums"><CreditAmount amount={(gameStarted ? currentBet : betAmount) / 5} /></p>
            </div>
          </div>

          {/* Bet Settings (only before game starts) */}
          {!gameStarted && (
            <div className="relative bg-dark-card/90 rounded-xl p-3 sm:p-4 xl:p-6 border border-green-500/20 space-y-3 sm:space-y-4 xl:space-y-6">
              {/* Top-Right Hint Option */}
              <div
                className="group absolute top-0 right-0 sm:right-1 z-20 inline-flex w-11 h-11 items-center justify-center rounded-lg text-gray-400 hover:text-green-400 focus-within:text-green-400 cursor-pointer touch-manipulation transition-colors"
                tabIndex={0}
                role="button"
                aria-label="Game payout info"
                aria-describedby="minesweeper-info"
              >
                <LightBulb size={18} className="sm:w-5 sm:h-5" />

                <div
                  id="minesweeper-info"
                  role="tooltip"
                  className="absolute right-0 top-[calc(100%+6px)] z-30 w-40 sm:w-48 rounded-lg border border-green-500/30 bg-dark-card/95 backdrop-blur-md p-2 sm:p-2.5 shadow-xl opacity-0 invisible pointer-events-none scale-95 origin-top-right transition-all duration-200 group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:pointer-events-auto group-focus-within:scale-100"
                >
                  <p className="text-green-400 text-xs sm:text-[13px] font-semibold leading-tight tabular-nums">
                    💎 Each gem = <CreditAmount amount={(betAmount / 5).toFixed(2)} />
                  </p>
                  <p className="mt-1 text-gray-400 text-[11px] sm:text-[12px] leading-snug tabular-nums">
                    Win up to <CreditAmount amount={((TOTAL_GEMS * betAmount) / 5).toFixed(2)} />
                  </p>
                </div>
              </div>

              {/* Mode Selector */}
              <div>
                <p className="text-gray-400 text-xs sm:text-sm mb-1.5 sm:mb-2 pr-8">
                  Game Mode:
                </p>
                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('basic');
                      setBetAmount(Math.min(betAmount, 8));
                    }}
                    className={`py-2 sm:py-2.5 px-3 min-h-11 rounded-lg font-bold text-xs sm:text-sm transition-all active:scale-[0.98] touch-manipulation ${
                      mode === 'basic'
                        ? 'bg-green-500 text-black shadow-sm shadow-green-500/20'
                        : 'bg-dark-surface text-gray-400 border border-green-500/20 hover:border-green-500/40'
                    }`}
                  >
                    Basic
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('advanced')}
                    className={`py-2 sm:py-2.5 px-3 min-h-11 rounded-lg font-bold text-xs sm:text-sm transition-all active:scale-[0.98] touch-manipulation ${
                      mode === 'advanced'
                        ? 'bg-cyan-500 text-black shadow-sm shadow-cyan-500/20'
                        : 'bg-dark-surface text-gray-400 border border-cyan-500/20 hover:border-cyan-500/40'
                    }`}
                  >
                    Advanced
                  </button>
                </div>
              </div>

              {/* Bet Amount Slider */}
              <BetAmountSlider
                setBetAmount={setBetAmount}
                maxBet={maxBet}
                betAmount={betAmount}
                accent={mode === 'advanced' ? 'cyan' : 'green'}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 sm:space-y-3">
            {!gameStarted ? (
              <GameStartButton
                onClick={startGame}
                disabled={balance < betAmount}
              >
                Start Game 
                {/* (-<CreditAmount amount={betAmount} />) */}
              </GameStartButton>
            ) : !gameOver ? (
              <div className="space-y-2 sm:space-y-3">
                <button
                  onClick={cashOut}
                  className="w-full font-bold py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl transition-all flex items-center justify-center gap-2 text-sm sm:text-base bg-linear-to-r from-yellow-500 to-orange-500 text-black hover:opacity-90 neon-glow cursor-pointer"
                >
                  <span className="tabular-nums">Cash Out (<CreditAmount amount={winnings.toFixed(2)} />)</span>
                </button>
                {gemsFound > 0 && (
                  <button
                    onClick={resetGame}
                    className="w-full bg-dark-card/90 border border-green-500/30 text-green-400 font-semibold py-2.5 sm:py-3 rounded-xl hover:bg-green-500/10 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer"
                  >
                    <ResetIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Restart Game</span>
                  </button>
                )}
              </div>
            ) : null}

            {gameStarted && gameOver && (
              <button
                onClick={resetGame}
                className="w-full bg-dark-card/90 border border-green-500/30 text-green-400 font-semibold py-2.5 sm:py-3 rounded-xl hover:bg-green-500/10 transition-colors flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer"
              >
                <ResetIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Restart Game</span>
              </button>
            )}
          </div>

          {/* Game Result */}
          {gameResult && (
            <div className={`p-3 rounded-xl border ${
              gameResult === 'win'
                ? 'bg-green-500/10 border-green-500/30'
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <p className={`text-sm font-bold text-center ${
                gameResult === 'win' ? 'text-green-400' : 'text-red-400'
              }`}>
                {gameResult === 'win' 
                  ? <>🎉 You won <CreditAmount amount={winnings.toFixed(2)} />!</>
                  : <>💥 Hit a mine! Lost <CreditAmount amount={currentBet.toFixed(2)} /></>}
              </p>
              {gameResult === 'win' && (
                <p className="text-xs text-gray-400 text-center mt-1">
                  Found {gemsFound} gems × <CreditAmount amount={(currentBet / 5).toFixed(2)} /> per gem
                </p>
              )}
            </div>
          )}
        </div>

        {/* Game Grid */}
        <div className="flex-1 flex items-center justify-center order-1 lg:order-2">
          <div className="bg-dark-card/48 backdrop-blur-sm border border-green-500/20 rounded-2xl p-4 sm:p-6 sm:px-12">
            {!gameStarted ? (
              <div className="text-center py-8 sm:py-5">
                <MinesweeperIcon className="w-16 h-16 sm:w-20 sm:h-20 text-green-400 mx-auto mb-4" />
                <h3 className="text-white text-xl sm:text-2xl font-bold mb-2">Minesweeper</h3>
                <p className="text-gray-400 text-sm sm:text-base mb-4">
                  Find gems, avoid mines!
                </p>
                <div className="text-gray-500 text-xs sm:text-sm space-y-1">
                  <p>Grid: {GRID_SIZE}×{GRID_SIZE} ({TOTAL_CELLS} cells)</p>
                  <p>Mines: {TOTAL_MINES} | Gems: {TOTAL_GEMS}</p>
                  {/* <p className="text-green-400 mt-2">
                    Each gem = Bet ÷ 5
                  </p> */}
                  {/* <p className="text-gray-400 text-[10px] mt-1">
                    {mode === 'basic' ? 'Basic' : 'Advanced'}: Max bet <CreditAmount amount={mode === 'basic' ? 8 : 20} />
                  </p> */}
                </div>
              </div>
            ) : (
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}>
                {grid.map((row, rowIndex) =>
                  row.map((cell, colIndex) => (
                    <button
                      key={`${rowIndex}-${colIndex}`}
                      onClick={() => revealCell(rowIndex, colIndex)}
                      disabled={cell.state !== 'hidden' || gameOver}
                      className={`w-12 h-12 sm:w-16 sm:h-16 rounded-lg font-bold text-lg sm:text-xl transition-all ${getCellColor(cell)} ${
                        cell.state === 'hidden' && !gameOver ? 'cursor-pointer hover:scale-105' : 'cursor-default'
                      }`}
                    >
                      <span className={
                        cell.content === 'mine' ? 'text-red-400' : 'text-green-400'
                      }>
                        {getCellContent(cell)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
