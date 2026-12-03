'use client';
import { Fragment, type ReactNode } from 'react';
import { useGameCurrency } from '@/context/GameCurrencyContext';

export default function PlayerGame({ children }: { children: ReactNode }) {
  const { isAuthLoaded, token } = useGameCurrency();
  return isAuthLoaded ? <Fragment key={token ?? 'guest'}>{children}</Fragment> : null;
}
