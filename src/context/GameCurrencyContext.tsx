import { createContext, useCallback, useContext, useEffect, useRef, useState, type Dispatch, type SetStateAction, ReactNode } from 'react';
import { clearStoredUser, getStoredState, setStoredBalance, setStoredUser } from '@/lib/storage/idb';
import { TRIAL_BALANCE } from '@/lib/wallet-constants';
import { LOGOUT_UNDO_MS } from '@/lib/wallet-constants';

interface GameCurrencyContextType {
  displayedBalance: number;
  setPlinkoDisplayOffset: Dispatch<SetStateAction<number>>;
  balance: number;
  /** Wallet snapshot taken once at page load — the "even" line for profit bars and resets. */
  sessionBaseline: number | null;
  username: string;
  /** True once the stored player profile (if any) has been loaded from IndexedDB. */
  isAuthLoaded: boolean;
  /** False while browsing in guest trial mode. */
  isSignedIn: boolean;
  isLogoutPending: boolean;
  token?: string;
  addBalance: (amount: number) => void;
  deductBalance: (amount: number) => boolean;
  /** Direct balance write — used by Plinko. */
  setBalance: Dispatch<SetStateAction<number>>;
  setUsername: (name: string) => void;
  /**
   * Marks the player as signed in: name is persisted in IndexedDB and shown
   * across the app. When `options.balance` is provided the wallet is replaced
   * with it (signup bonus / balance restored from MongoDB on login).
   */
  loginUser: (username: string, options?: { balance?: number; token?: string }) => void;
  /**
   * Gmail-style soft logout: switches to the 50-credit guest trial right away, then
   * keeps a local snapshot during the undo window. Pair with
   * an Undo toast — `undoLogout()` inside the window restores everything.
   */
  beginLogout: () => void;
  /** Reverses `beginLogout` if it is still inside the undo window. */
  undoLogout: () => void;
}

const GUEST_NAME = 'Player';
const LOGOUT_SNAPSHOT_KEY = 'neon-arcade:logout-snapshot';

function clearLogoutSnapshot() {
  try {
    sessionStorage.removeItem(LOGOUT_SNAPSHOT_KEY);
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

interface WalletState {
  username: string;
  balance: number;
  sessionBaseline: number | null;
  isAuthLoaded: boolean;
}

interface LogoutSnapshot {
  token?: string;
  username: string;
  balance: number;
  expiresAt: number;
}

const normalizeCurrency = (value: number): number =>
  Number.isFinite(value) ? Math.max(0, Math.round(value * 100) / 100) : 0;

const GameCurrencyContext = createContext<GameCurrencyContextType | undefined>(undefined);

export function GameCurrencyProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<WalletState>({
    username: GUEST_NAME,
    balance: TRIAL_BALANCE,
    sessionBaseline: null,
    isAuthLoaded: false,
  });
  const [token, setToken] = useState<string>();
  const [isLogoutPending, setIsLogoutPending] = useState(false);
  const [plinkoDisplayOffset, setPlinkoDisplayOffset] = useState(0);
  const balanceRef = useRef(TRIAL_BALANCE);
  const usernameRef = useRef(GUEST_NAME);
  const hasLocalMutationRef = useRef(false);
  /** Keeps the previous player available during the logout undo window. */
  const pendingLogoutRef = useRef<{ timer: ReturnType<typeof setTimeout>; snapshot: LogoutSnapshot } | null>(null);

  const { balance, username, sessionBaseline, isAuthLoaded } = wallet;

  // Boot: load the wallet and the player profile from IndexedDB, then decide
  // the starting funds. Signed-out players with no saved wallet start a 50-credit
  // trial; signed-in players keep their saved balance (signup grants 100).
  useEffect(() => {
    let active = true;
    void getStoredState()
      .then(async ({ balance: storedBalance, user: storedUser }) => {
        if (storedUser?.token) {
          const res = await fetch('/api/auth/balance', {headers:{Authorization:'Bearer '+storedUser.token},cache:'no-store'}).catch(()=>null);
          if (!active || hasLocalMutationRef.current) return;
          if (res?.ok) storedBalance = (await res.json()).balance;
          else if (res?.status === 401) { storedUser = null; storedBalance = TRIAL_BALANCE; await clearStoredUser(); await setStoredBalance(TRIAL_BALANCE); }
          // During an outage keep the signed-in profile and display its cached balance.
        }
        if (!active) return;
        if (hasLocalMutationRef.current) {
          setWallet(current => ({ ...current, isAuthLoaded: true }));
          return;
        }

        const validSession = Boolean(storedUser?.token);
        const hydratedBalance = normalizeCurrency(
          storedUser && !validSession ? TRIAL_BALANCE : storedBalance ?? TRIAL_BALANCE
        );
        const hydratedUsername = validSession ? storedUser!.username : GUEST_NAME;
        setToken(storedUser?.token);
        balanceRef.current = hydratedBalance;
        usernameRef.current = hydratedUsername;
        setWallet({
          username: hydratedUsername,
          balance: hydratedBalance,
          sessionBaseline: hydratedBalance,
          isAuthLoaded: true,
        });
      })
      .catch(() => {
        if (active) setWallet(current => ({ ...current, isAuthLoaded: true }));
      });
    return () => {
      active = false;
    };
  }, []);

  const setBalance = useCallback<Dispatch<SetStateAction<number>>>((value) => {
    const nextBalance = normalizeCurrency(typeof value === 'function' ? value(balanceRef.current) : value);
    hasLocalMutationRef.current = true;
    balanceRef.current = nextBalance;
    setWallet(current => ({ ...current, balance: nextBalance }));
    void setStoredBalance(nextBalance).catch(() => {
      console.error('Could not save the wallet to IndexedDB.');
    });
  }, []);

  const addBalance = useCallback((amount: number) => {
    if (!Number.isFinite(amount)) return;
    setBalance(prev => prev + amount);
  }, [setBalance]);

  const deductBalance = useCallback((amount: number): boolean => {
    if (!Number.isFinite(amount) || amount < 0) return false;
    if (balanceRef.current >= normalizeCurrency(amount)) {
      setBalance(prev => prev - amount);
      return true;
    }
    return false;
  }, [setBalance]);

  const cancelPendingLogout = useCallback(() => {
    if (pendingLogoutRef.current) {
      clearTimeout(pendingLogoutRef.current.timer);
      pendingLogoutRef.current = null;
    }
    clearLogoutSnapshot();
    setIsLogoutPending(false);
  }, []);

  const setUsername = useCallback((name: string) => {
    usernameRef.current = name;
    setWallet(current => ({ ...current, username: name }));
  }, []);

  const loginUser = useCallback((name: string, options?: { balance?: number; token?: string }) => {
    // Signing in clears any pending logout snapshot.
    cancelPendingLogout();
    usernameRef.current = name;
    setWallet(current => ({ ...current, username: name, isAuthLoaded:true }));
    setToken(options?.token);
    void setStoredUser(name, options?.token).catch(() => {
      console.error('Could not save the player profile to IndexedDB.');
    });
    if (typeof options?.balance === 'number' && Number.isFinite(options.balance)) {
      const nextBalance = normalizeCurrency(options.balance);
      hasLocalMutationRef.current = true;
      balanceRef.current = nextBalance;
      setWallet(current => ({ ...current, balance: nextBalance }));
      void setStoredBalance(nextBalance).catch(() => {
        console.error('Could not save the wallet to IndexedDB.');
      });
    }
  }, [cancelPendingLogout]);

  /** Switches the UI to the guest trial without touching the server. */
  const enterGuestMode = useCallback(() => {
    setToken(undefined);
    usernameRef.current = GUEST_NAME;
    setWallet(current => ({ ...current, username: GUEST_NAME }));
    void clearStoredUser().catch(() => {
      console.error('Could not clear the player profile from IndexedDB.');
    });
    hasLocalMutationRef.current = true;
    balanceRef.current = TRIAL_BALANCE;
    setWallet(current => ({ ...current, balance: TRIAL_BALANCE }));
    void setStoredBalance(TRIAL_BALANCE).catch(() => {
      console.error('Could not reset the wallet to trial mode.');
    });
  }, []);

  const beginLogout = useCallback(() => {
    cancelPendingLogout();
    const snapshot: LogoutSnapshot = {
      username: usernameRef.current,
      balance: balanceRef.current,
      token,
      expiresAt: Date.now() + LOGOUT_UNDO_MS,
    };
    try {
      sessionStorage.setItem(LOGOUT_SNAPSHOT_KEY, JSON.stringify(snapshot));
    } catch {
      // Undo remains available in memory when storage is unavailable.
    }
    enterGuestMode();
    setIsLogoutPending(true);

    const timer = setTimeout(cancelPendingLogout, LOGOUT_UNDO_MS);
    pendingLogoutRef.current = { timer, snapshot };
  }, [cancelPendingLogout, enterGuestMode, token]);

  const undoLogout = useCallback(() => {
    const pending = pendingLogoutRef.current;
    let snapshot = pending?.snapshot;
    if (!snapshot) {
      try {
        const stored = JSON.parse(sessionStorage.getItem(LOGOUT_SNAPSHOT_KEY) ?? 'null') as Partial<LogoutSnapshot> | null;
        if (
          stored &&
          typeof stored.username === 'string' &&
          typeof stored.balance === 'number' &&
          Number.isFinite(stored.balance) &&
          typeof stored.expiresAt === 'number' &&
          stored.expiresAt > Date.now()
        ) {
          snapshot = {
            username: stored.username,
            token: stored.token,
            balance: normalizeCurrency(stored.balance),
            expiresAt: stored.expiresAt,
          };
        }
      } catch {
        // Ignore missing, malformed, or unavailable session storage.
      }
    }
    if (!snapshot || snapshot.expiresAt <= Date.now()) {
      cancelPendingLogout();
      return;
    }
    cancelPendingLogout();
    loginUser(snapshot.username, { balance: snapshot.balance, token: snapshot.token });
  }, [cancelPendingLogout, loginUser]);

  const isSignedIn = isAuthLoaded && Boolean(token);

  return (
    <GameCurrencyContext.Provider
      value={{ displayedBalance: balance + plinkoDisplayOffset, setPlinkoDisplayOffset, token, balance, sessionBaseline, username, isAuthLoaded, isSignedIn, isLogoutPending, addBalance, deductBalance, setBalance, setUsername, loginUser, beginLogout, undoLogout }}
    >
      {children}
    </GameCurrencyContext.Provider>
  );
}

export function useGameCurrency() {
  const context = useContext(GameCurrencyContext);
  if (context === undefined) {
    throw new Error('useGameCurrency must be used within a GameCurrencyProvider');
  }
  return context;
}
