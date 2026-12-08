'use client';

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  DROP_BET, generatePath, pickSlotIndex, MULTIPLIERS,
  canAffordDrop,
  computeWaypoints,
  type BallPath,
  type BoardGeometry,
  type PathMove,
  type RoundSummary,
} from '@/engine/plinkoEngine';
import { useGameCurrency } from '@/context/GameCurrencyContext';

export interface ActiveBall {
  id: string;
  path: PathMove[];
  anim: BallPath;
  startTime: number;
  color: string;
  slotIndex: number;
  multiplier: number;
  payout: number;
  isServerRound: boolean;
}

export interface LandEvent {
  id: string;
  slotIndex: number;
  multiplier: number;
  at: number;
}

type RecentRound = RoundSummary;

const BALL_COLORS = [
  '#ff3b3b', '#ff6b00', '#ffd000', '#ff2d95', '#b14bff',
  '#ff5e7d', '#ff9500', '#e0ff00', '#ff00aa', '#ff4444',
];

const MAX_IN_FLIGHT = 4;
const MAX_RECENT = 8;

/** localStorage ledger of round ids whose payout this wallet already collected. */
const CREDITED_KEY = 'neon-arcade:plinko:credited-rounds';

function readCreditedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(CREDITED_KEY);
    return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set<string>();
  }
}

function persistCreditedSet(set: Set<string>): void {
  try {
    localStorage.setItem(CREDITED_KEY, JSON.stringify(Array.from(set).slice(-200)));
  } catch {
    // private mode / storage full — worst case a payout re-credits once
  }
}

interface UsePlinkoGameOptions {
  username: string;
  /** Live board geometry; re-read on every drop so resizes are respected. */
  geometryRef: MutableRefObject<BoardGeometry>;
}

export function usePlinkoGame({ username, geometryRef }: UsePlinkoGameOptions) {
  const { displayedBalance: balance, addBalance, deductBalance, token, setBalance, setPlinkoDisplayOffset } = useGameCurrency();

  const mounted = useRef(true);
  const ballsRef = useRef<ActiveBall[]>([]);
  const landEventsRef = useRef<LandEvent[]>([]);
  const inFlightRef = useRef(0);
  const [pendingCount, setPendingCount] = useState(0);

  const [lastWin, setLastWin] = useState<number | null>(null);
  const [profit, setProfit] = useState(0);
  const [totalDrops, setTotalDrops] = useState(0);
  const [recentRounds, setRecentRounds] = useState<RecentRound[]>([]);
  const [outOfCredits, setOutOfCredits] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pushLandEvent = useCallback((event: LandEvent) => {
    landEventsRef.current = [...landEventsRef.current.slice(-5), event];
  }, []);

  /** Credits the payout of a finished round and removes its ball. */
  const settleBall = useCallback(
    (ball: ActiveBall) => {
      if (!ballsRef.current.some(activeBall => activeBall.id === ball.id)) return;
      ballsRef.current = ballsRef.current.filter((b) => b.id !== ball.id);
      if (ball.isServerRound) setPlinkoDisplayOffset(offset => offset + ball.payout);
      setPendingCount(ballsRef.current.length);
      const credited = readCreditedSet();
      credited.add(ball.id);
      persistCreditedSet(credited);
      if (!ball.isServerRound && ball.payout > 0) addBalance(ball.payout);
      setProfit(total => total + ball.payout);
      setLastWin(ball.payout);
      pushLandEvent({
        id: ball.id,
        slotIndex: ball.slotIndex,
        multiplier: ball.multiplier,
        at: Date.now(),
      });
    },
    [addBalance, pushLandEvent, setPlinkoDisplayOffset],
  );

  const clearAllBalls = useCallback(() => {
    for (const ball of ballsRef.current) settleBall(ball);
    ballsRef.current = [];
    landEventsRef.current = [];
    setPendingCount(0);
  }, [settleBall]);

  // --- refresh the recent-rounds ledger (never touches the wallet) ---------
  const syncRounds = useCallback(async () => {
    try {
      if (!token) return;
      const res = await fetch('/api/plinko/state', {headers:{Authorization:'Bearer '+token},
        cache: 'no-store',
      });
      const data = await res.json();
      if (data?.ok) {
        setRecentRounds(Array.isArray(data.rounds) ? data.rounds.slice(0, MAX_RECENT) : []);
      }
    } catch {
      // offline — ledger refresh is cosmetic, ignore
    }
  }, [token]);

  // --- stale-while-revalidate (rounds ledger only) --------------------------
  // When the window regains focus or the network returns, quietly refresh the
  // recent-rounds list. The WALLET is deliberately never revalidated here —
  // it is IndexedDB-first, and acting on a stale balance could cost money.
  useEffect(() => {
    const revalidate = () => {
      if (document.visibilityState === 'visible') void syncRounds();
    };
    window.addEventListener('focus', revalidate);
    document.addEventListener('visibilitychange', revalidate);
    window.addEventListener('online', revalidate);
    return () => {
      window.removeEventListener('focus', revalidate);
      document.removeEventListener('visibilitychange', revalidate);
      window.removeEventListener('online', revalidate);
    };
  }, [syncRounds]);

  useEffect(() => {
    let active=true;
    void Promise.resolve().then(()=>{
      if (!active) return;
      if (token) return syncRounds();
      try {
        const rounds: RecentRound[]=JSON.parse(localStorage.getItem('neon-arcade:guest-rounds') ?? '[]');
        setRecentRounds(rounds);
        const credited=readCreditedSet();
        let owed=0;
        for(const round of rounds) {
          if (credited.has(round.id)) continue;
          credited.add(round.id);
          owed+=round.payout;
        }
        persistCreditedSet(credited);
        if (owed>0) addBalance(owed);
      } catch { /* local history unavailable */ }
    });
    return ()=>{active=false;};
  }, [token,syncRounds,addBalance]);

  // --- drop ----------------------------------------------------------------
  const drop = useCallback(async () => {
    if (inFlightRef.current >= (token ? 1 : MAX_IN_FLIGHT)) return;
    // Charge the wallet up-front — every single drop costs the bet.
    if (token ? !canAffordDrop(balance) : !deductBalance(DROP_BET)) {
      setOutOfCredits(true);
      return;
    }

    if (token) setPlinkoDisplayOffset(offset => offset - DROP_BET);
    inFlightRef.current += 1;
    // Stripe-style idempotency: one UUID per drop, reused on every retry of
    // THIS drop. The server books the round under this key, so a retried
    // request replays the sealed outcome instead of creating a new round.
    const roundId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const requestDrop = async (): Promise<Response> => {
      let lastResponse: Response | null = null;
      // Initial attempt + one automatic retry, both carrying the SAME
      // Idempotency-Key so the server-side dedupe keeps them safe.
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          if (!token) {
            const slotIndex=pickSlotIndex();
            const multiplier=MULTIPLIERS[slotIndex];
            return Response.json({ok:true,round:{id:roundId,slotIndex,multiplier,bet:DROP_BET,payout:DROP_BET*multiplier,path:generatePath(slotIndex)}});
          }
          const res = await fetch('/api/plinko/drop', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Idempotency-Key': roundId, Authorization:'Bearer '+token,
            },
            body: JSON.stringify({ username, roundId }),
          });
          if (res.ok || (res.status >= 400 && res.status < 500)) {
            // Success or a definite client error — never retry those.
            return res;
          }
          lastResponse = res; // 5xx — fall through to the retry
        } catch (err) {
          lastResponse = undefined as unknown as Response;
          if (attempt === 1) throw err;
        }
      }
      return lastResponse as Response;
    };

    try {
      const res = await requestDrop();
      const data = await res.json().catch(() => undefined);

      if (!mounted.current) return;
      if (!res.ok || !data?.ok || !data.round) {
        // Server refused — give the bet back so the player never loses money
        // on a drop that did not happen.
        if (!token) addBalance(DROP_BET);
        if (res.status === 402) setOutOfCredits(true);
        else setError(data?.error ?? 'Could not confirm this drop.');
        return;
      }

      if (token) {
        // The server balance includes the payout. Reveal it when the ball lands.
        setPlinkoDisplayOffset(offset => offset - data.round.payout);
        setBalance(data.balance);
      }
      if (token) void syncRounds();
      else {
        const summary={...data.round,createdAt:new Date().toISOString()};
        setRecentRounds(old=>[summary,...old].slice(0,MAX_RECENT));
        try {
          const old=JSON.parse(localStorage.getItem('neon-arcade:guest-rounds') ?? '[]');
          localStorage.setItem('neon-arcade:guest-rounds',JSON.stringify([summary,...old].slice(0,MAX_RECENT)));
        } catch { /* local storage unavailable */ }
      }
      const round = data.round as {
        id: string;
        slotIndex: number;
        multiplier: number;
        payout: number;
        bet: number;
        path: PathMove[];
      };

      setOutOfCredits(false);
      setError(null);
      setTotalDrops((n) => n + 1);

      const ball: ActiveBall = {
        id: round.id,
        path: round.path,
        anim: computeWaypoints(round.path, geometryRef.current),
        startTime: Date.now(),
        color: BALL_COLORS[Math.floor(Math.random() * BALL_COLORS.length)] ?? '#ff3b3b',
        slotIndex: round.slotIndex,
        multiplier: round.multiplier,
        payout: round.payout,
        isServerRound: Boolean(token),
      };
      ballsRef.current = [...ballsRef.current, ball];
      setPendingCount(ballsRef.current.length);


    } catch {
      if (!mounted.current) return;
      if (!token) addBalance(DROP_BET);
      setError(token ? 'Could not confirm the drop. Refresh to check your wallet.' : 'Network error — the bet was refunded.');
    } finally {
      // Release the temporary debit. A successful response already includes the fee.
      if (token && mounted.current) setPlinkoDisplayOffset(offset => offset + DROP_BET);
      inFlightRef.current -= 1;
    }
  }, [addBalance, balance, deductBalance, geometryRef, username, token, setBalance, syncRounds, setPlinkoDisplayOffset]);

  // --- reset the board state without changing the shared wallet ------------
  const reset = useCallback(async () => {
    clearAllBalls();
    setLastWin(null);
    setProfit(0);
    setTotalDrops(0);
    setRecentRounds([]);
    setOutOfCredits(false);
    setError(null);
  }, [clearAllBalls]);

  // --- geometry resync (called by the canvas on resize) --------------------
  const resyncGeometry = useCallback(() => {
    ballsRef.current = ballsRef.current.map((ball) => ({
      ...ball,
      anim: computeWaypoints(ball.path, geometryRef.current),
    }));
  }, [geometryRef]);

  // --- cleanup ---------------------------------------------------------------
  useEffect(() => {
    mounted.current=true;

    return () => {
      mounted.current=false;
      setPlinkoDisplayOffset(0);
    };
  }, [setPlinkoDisplayOffset]);

  const canDrop = !outOfCredits && canAffordDrop(balance);

  return {
    ballsRef,
    settleBall,
    landEventsRef,
    balance,
    lastWin,
    profit,
    totalDrops,
    recentRounds,
    outOfCredits,
    error,
    pendingCount,
    canDrop,
    drop,
    reset,
    resyncGeometry,
    clearError: () => setError(null),
  };
}
