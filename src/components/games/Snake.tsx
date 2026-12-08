"use client";

import { CreditAmount } from '@/components/ui/CreditAmount';
import { useSavedGame } from '@/hooks/useSavedGame';
import GameStartButton from '@/components/games/GameStartButton';
import { SNAKE_APPLE_PAYOUT } from '@/lib/games';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ResetIcon } from '../../assets/svg/Icons';
import { SnakeIcon } from '../../assets/svg/GameIcons';
import { useGameCurrency } from '../../context/GameCurrencyContext';

type Position = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const GRID_SIZE = 20;
const CELL_PERCENT = 100 / GRID_SIZE;
const HEAD_ROTATION: Record<Direction, number> = { UP: -90, DOWN: 90, LEFT: 180, RIGHT: 0 };
const INITIAL_SPEED = 150;
const GAME_COST = 1;

export default function Snake() {
  const {signed, send} = useSavedGame('snake');
  const { balance, deductBalance, addBalance } = useGameCurrency();
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 15, y: 15 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [isRunning, setIsRunning] = useState(false);
  const [isGameActive, setIsGameActive] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const pendingSteps = useRef<Direction[]>([]);
  const directionRef = useRef<Direction>('RIGHT');
  const creditedApplesRef = useRef(0);

  // Credit each scored apple once, including when effects are replayed.
  useEffect(() => {
    const apples = Math.floor(score / 10);
    const uncredited = apples - creditedApplesRef.current;
    if (uncredited > 0) {
      creditedApplesRef.current = apples;
      if (!signed) addBalance(uncredited * SNAKE_APPLE_PAYOUT);
    }
  }, [score, addBalance, signed]);

  /**
   * Picks a random FREE cell for the next apple. Returns null when the snake
   * covers the whole board (victory) — never loops forever.
   */
  const generateFood = useCallback((snakeBody: Position[]): Position | null => {
    const totalCells = GRID_SIZE * GRID_SIZE;
    if (snakeBody.length >= totalCells) return null;

    const occupied = new Set(snakeBody.map(seg => seg.y * GRID_SIZE + seg.x));
    const freeCells: number[] = [];
    for (let i = 0; i < totalCells; i++) {
      if (!occupied.has(i)) freeCells.push(i);
    }
    if (freeCells.length === 0) return null;

    const pick = freeCells[Math.floor(Math.random() * freeCells.length)] as number;
    return { x: pick % GRID_SIZE, y: Math.floor(pick / GRID_SIZE) };
  }, []);

  const resetGame = useCallback(async () => {
    const reply = signed ? await send(true) : null;
    if (signed ? !reply : !deductBalance(GAME_COST)) return false;
    pendingSteps.current=[];
    creditedApplesRef.current = 0;
    const initialSnake = [{ x: 10, y: 10 }];
    setSnake(initialSnake);
    setFood(reply?.food !== undefined ? {x:reply.food%20,y:Math.floor(reply.food/20)} : generateFood(initialSnake) ?? { x: 15, y: 15 });
    setDirection('RIGHT');
    directionRef.current = 'RIGHT';
    setGameOver(false);
    setGameWon(false);
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setIsRunning(true);
    setIsGameActive(true);
    return true;
  }, [generateFood, deductBalance,signed,send]);

  const moveSnake = useCallback(async () => {
    const head = { ...snake[0] };
    const dir = directionRef.current;

    switch (dir) {
      case 'UP': head.y -= 1; break;
      case 'DOWN': head.y += 1; break;
      case 'LEFT': head.x -= 1; break;
      case 'RIGHT': head.x += 1; break;
    }

    let nextFoodCell: number | undefined;
    if (signed) {
      pendingSteps.current.push(dir);
      const collision = head.x<0 || head.y<0 || head.x>=20 || head.y>=20 || snake.some(s=>s.x===head.x && s.y===head.y);
      if (collision || (head.x===food.x && head.y===food.y) || pendingSteps.current.length>=256) {
        const reply=await send(false,{directions:pendingSteps.current});
        if (!reply) {setIsRunning(false); pendingSteps.current.pop(); return;}
        pendingSteps.current=[];
        nextFoodCell=reply.food;
      }
    }
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      setGameOver(true);
      setIsRunning(false);
      setHighScore(prev => Math.max(prev, score));
      return;
    }

    if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
      setGameOver(true);
      setIsRunning(false);
      setHighScore(prev => Math.max(prev, score));
      return;
    }

    const newSnake = [head, ...snake];

    if (head.x === food.x && head.y === food.y) {
      setScore(prev => prev + 10);
      setSpeed(prev => Math.max(50, prev - 3));

      // The next apple spawns immediately — as long as a free cell exists.
      const nextFood = nextFoodCell === undefined ? generateFood(newSnake) : nextFoodCell<0 ? null : {x:nextFoodCell%20,y:Math.floor(nextFoodCell/20)};
      if (nextFood === null) {
        // Board fully covered: victory, no more apples to place.
        setGameWon(true);
        setIsRunning(false);
        setHighScore(prev => Math.max(prev, score + 10));
      } else {
        setFood(nextFood);
      }
    } else {
      newSnake.pop();
    }

    setSnake(newSnake);
  }, [food, generateFood, score, snake,signed,send]);

  useEffect(() => {
    if (!isRunning || gameOver || gameWon) return;
    const tick = setTimeout(moveSnake, speed);
    return () => clearTimeout(tick);
  }, [isRunning, gameOver, gameWon, moveSnake, speed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isGameActive) return;
      const dir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (dir !== 'DOWN') { directionRef.current = 'UP'; setDirection('UP'); }
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (dir !== 'UP') { directionRef.current = 'DOWN'; setDirection('DOWN'); }
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (dir !== 'RIGHT') { directionRef.current = 'LEFT'; setDirection('LEFT'); }
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (dir !== 'LEFT') { directionRef.current = 'RIGHT'; setDirection('RIGHT'); }
          e.preventDefault();
          break;
        case ' ':
          if (!gameOver && !gameWon) {
            setIsRunning(prev => !prev);
          }
          e.preventDefault();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, gameWon, isGameActive]);

  const handleDirectionButton = (newDir: Direction) => {
    if (!isGameActive) return;
    const dir = directionRef.current;
    if (
      (newDir === 'UP' && dir !== 'DOWN') ||
      (newDir === 'DOWN' && dir !== 'UP') ||
      (newDir === 'LEFT' && dir !== 'RIGHT') ||
      (newDir === 'RIGHT' && dir !== 'LEFT')
    ) {
      directionRef.current = newDir;
      setDirection(newDir);
    }
  };

  return (
    <div className="flex flex-col items-center px-2 py-4 sm:px-4">
      <div className="backdrop-blur-sm  p-3 sm:p-6 max-w-lg w-full lg:max-w-5xl lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6">
        <div className="flex items-center justify-between mb-3 sm:mb-4 lg:col-start-1 lg:row-start-1">
          <div className="text-center">
            <p className="text-gray-500 text-xs sm:text-sm">Score</p>
            <p className="text-xl sm:text-2xl font-bold text-green-400 tabular-nums">{score}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-500 text-xs sm:text-sm">High Score</p>
            <p className="text-xl sm:text-2xl font-bold text-cyan-400 tabular-nums">{highScore}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-500 text-xs sm:text-sm">Length</p>
            <p className="text-xl sm:text-2xl font-bold text-teal-400 tabular-nums">{snake.length}</p>
          </div>
        </div>

        <div className="flex items-start justify-center mb-3 sm:mb-4 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:mb-0">
          <div
            className="relative aspect-square w-full max-w-100 overflow-hidden rounded-lg border-2 border-green-500/30 bg-[#071510] lg:max-w-120"
            style={{
              backgroundImage: 'linear-gradient(to right, #34d39915 1px, transparent 1px), linear-gradient(to bottom, #34d39915 1px, transparent 1px)',
              backgroundSize: `${CELL_PERCENT}% ${CELL_PERCENT}%`,
            }}
          >
            {snake.map((segment, index) => {
              const isHead = index === 0;
              return (
                <div
                  key={index}
                  aria-hidden="true"
                  className="absolute p-px"
                  style={{
                    left: `${segment.x * CELL_PERCENT}%`,
                    top: `${segment.y * CELL_PERCENT}%`,
                    width: `${CELL_PERCENT}%`,
                    height: `${CELL_PERCENT}%`,
                    rotate: isHead ? `${HEAD_ROTATION[direction]}deg` : undefined,
                  }}
                >
                  {isHead ? (
                    <div className="relative size-full rounded-[35%_50%_50%_35%] bg-linear-to-r from-emerald-500 to-lime-300 shadow-[0_0_8px_#4ade8070]">
                      <span className="absolute top-[19%] right-[23%] size-[22%] rounded-full border border-lime-100 bg-emerald-950" />
                      <span className="absolute right-[23%] bottom-[19%] size-[22%] rounded-full border border-lime-100 bg-emerald-950" />
                    </div>
                  ) : (
                    <div className="size-full rounded-[30%] bg-linear-to-br from-emerald-300 to-emerald-700 inset-shadow-sm inset-shadow-emerald-200/40" />
                  )}
                </div>
              );
            })}

            {!gameWon && (
              <div
                aria-hidden="true"
                className="absolute drop-shadow-[0_0_4px_#f43f5e80]"
                style={{
                  left: `${food.x * CELL_PERCENT}%`,
                  top: `${food.y * CELL_PERCENT}%`,
                  width: `${CELL_PERCENT}%`,
                  height: `${CELL_PERCENT}%`,
                }}
              >
                <span className="absolute top-[7%] left-[47%] h-[25%] w-[9%] -rotate-12 rounded-full bg-amber-300" />
                <span className="absolute top-[7%] left-[53%] h-[19%] w-[30%] -rotate-30 rounded-[70%_10%] bg-lime-400" />
                <span className="absolute inset-x-[10%] top-[29%] bottom-[8%] rounded-[38%_38%_46%_46%] bg-linear-to-br from-red-400 via-red-500 to-rose-800">
                  <span className="absolute top-[16%] left-[17%] h-[38%] w-[19%] rotate-24 rounded-full bg-red-100/70" />
                </span>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center">
                <p className="text-green-400 text-2xl font-bold mb-2">Game Over!</p>
                <p className="text-white text-lg">Score: {score}</p>
                <p className="text-cyan-300 text-sm mt-1 tabular-nums">Earned <CreditAmount amount={((Math.floor(score / 10)) * SNAKE_APPLE_PAYOUT).toFixed(2)} /></p>
                <GameStartButton
                  onClick={resetGame}
                  disabled={balance < GAME_COST}
                  className="mt-4 w-auto lg:hidden"
                >
                  {balance >= GAME_COST ? <>Play Again (-<CreditAmount amount={GAME_COST} />)</> : 'Not Enough Credits'}
                </GameStartButton>
              </div>
            )}

            {gameWon && (
              <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center">
                <p className="text-cyan-400 text-2xl font-bold mb-1">You Win!</p>
                <p className="text-green-400 text-sm mb-2">You covered the whole board!</p>
                <p className="text-white text-lg">Score: {score}</p>
                <p className="text-cyan-300 text-sm mt-1 tabular-nums">Earned <CreditAmount amount={((Math.floor(score / 10)) * SNAKE_APPLE_PAYOUT).toFixed(2)} /></p>
                <GameStartButton
                  onClick={resetGame}
                  disabled={balance < GAME_COST}
                  className="mt-4 w-auto lg:hidden"
                >
                  {balance >= GAME_COST ? <>Play Again (-<CreditAmount amount={GAME_COST} />)</> : 'Not Enough Credits'}
                </GameStartButton>
              </div>
            )}

            {!isRunning && !gameOver && !gameWon && (
              <div className="absolute inset-0 bg-black flex flex-col items-center justify-center">
                <SnakeIcon className="w-10 h-10 text-green-400 mb-2" />
                <p className="text-green-400 text-xl font-bold mb-2">Snake</p>
                <p className="text-gray-400 text-sm mb-4">Press Space or tap Start</p>
                <GameStartButton
                  onClick={() => {
                    void resetGame();
                  }}
                  disabled={balance < GAME_COST}
                  className="w-auto lg:hidden"
                >
                  {balance >= GAME_COST ? <>Start Game (-<CreditAmount amount={GAME_COST} />)</> : 'Not Enough Credits'}
                </GameStartButton>
                <p className="mt-3 text-center text-xs text-gray-400">
                  Every apple pays <CreditAmount amount={SNAKE_APPLE_PAYOUT.toFixed(2)} />
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-start-1 lg:row-start-2">
          <div className="grid grid-cols-3 gap-2 max-w-45 mx-auto mb-4">
            <div></div>
            <button
              onClick={() => handleDirectionButton('UP')}
              className="bg-dark-surface border border-green-500/30 text-green-400 font-bold py-3 rounded-lg hover:bg-green-500/10 transition-colors"
            >
              ▲
            </button>
            <div></div>
            <button
              onClick={() => handleDirectionButton('LEFT')}
              className="bg-dark-surface border border-green-500/30 text-green-400 font-bold py-3 rounded-lg hover:bg-green-500/10 transition-colors"
            >
              ◀
            </button>
            <button
              onClick={() => { if (isGameActive && !gameOver && !gameWon) setIsRunning(prev => !prev); }}
              className="bg-dark-surface border border-cyan-500/30 text-cyan-400 font-bold py-3 rounded-lg hover:bg-cyan-500/10 transition-colors text-sm"
            >
              {isRunning ? '⏸' : '▶'}
            </button>
            <button
              onClick={() => handleDirectionButton('RIGHT')}
              className="bg-dark-surface border border-green-500/30 text-green-400 font-bold py-3 rounded-lg hover:bg-green-500/10 transition-colors"
            >
              ▶
            </button>
            <div></div>
            <button
              onClick={() => handleDirectionButton('DOWN')}
              className="bg-dark-surface border border-green-500/30 text-green-400 font-bold py-3 rounded-lg hover:bg-green-500/10 transition-colors"
            >
              ▼
            </button>
            <div></div>
          </div>

          <div className="sm:flex gap-2 sm:gap-3 hidden ">
            <GameStartButton
              onClick={resetGame}
              disabled={balance < GAME_COST}
            >
              <ResetIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="lg:hidden">New Game</span>
              <span className="hidden lg:inline">
                {balance < GAME_COST
                  ? 'Not Enough Credits'
                  : gameOver || gameWon
                    ? <>Play Again (-<CreditAmount amount={GAME_COST} />)</>
                    : isGameActive ? 'New Game' : <>Start Game (-<CreditAmount amount={GAME_COST} />)</>}
              </span>
            </GameStartButton>
          </div>


        </div>
      </div>
    </div>
  );
}
