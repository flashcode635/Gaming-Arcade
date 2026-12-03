'use client';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useGameCurrency } from '@/context/GameCurrencyContext';
import type { Board } from '@/components/sudoku/sudokuLogic';
import type { PathMove } from '@/engine/plinkoEngine';

interface Reply {
  runId: string;
  sequence: number;
  balance: number;
  food?: number;
  symbol?: number;
  mine?: boolean;
  mines?: number[];
  board?: Array<'X' | 'O' | null>;
  puzzle?: Board;
  errors?: number;
  correct?: boolean;
  solved?: boolean;
  path?: PathMove[];
  slotIndex?: number;
  multiplier?: number;
  payout?: number;
}
export function useSavedGame(game: string) {
  const { token, setBalance } = useGameCurrency();
  const run = useRef<Reply | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const send = useCallback(
    async (begin: boolean, input: Record<string, unknown> = {}) => {
      if (!token || busy.current || (!begin && !run.current)) return null;
      busy.current = true;
      const body = JSON.stringify({
        game,
        key: crypto.randomUUID(),
        input,
        ...(begin
          ? { previousRunId: run.current?.runId }
          : { runId: run.current!.runId, sequence: run.current!.sequence }),
      });
      try {
        for (let attempt = 0; ; attempt++) {
          try {
            const response = await fetch('/api/play', {
              method: 'POST',
              headers: {
                Authorization: 'Bearer ' + token,
                'Content-Type': 'application/json',
              },
              body,
            });
            const data = await response.json();
            if (!response.ok) {
              if (response.status >= 500 && !attempt) continue;
              if (mounted.current) toast.error(data.error ?? 'Could not save this move.');
              return null;
            }
            if (!mounted.current) return null;
            run.current = data;
            setBalance(data.balance);
            return data as Reply;
          } catch (error) {
            if (attempt) throw error;
          }
        }
      } catch {
        if (mounted.current)
          toast.error('Could not confirm this move. Refresh to check your wallet.');
        return null;
      } finally {
        busy.current = false;
      }
    },
    [game, token, setBalance],
  );
  return { signed: Boolean(token), send };
}
