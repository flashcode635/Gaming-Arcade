'use client';
import { Fragment, type ReactNode } from 'react';
import { useGameCurrency } from '@/context/GameCurrencyContext';

import GameLoader from './GameLoader';
import type { GameType } from '@/lib/games';

export default function PlayerGame({ children, game }: { children: ReactNode; game: GameType }) {
  const { isAuthLoaded, token } = useGameCurrency();
  return isAuthLoaded ? <Fragment key={token ?? 'guest'}>{children}</Fragment> : <GameLoader game={game} />;
}
