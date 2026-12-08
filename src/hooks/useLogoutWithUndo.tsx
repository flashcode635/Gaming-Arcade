'use client';

import { CreditAmount } from '@/components/ui/CreditAmount';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useGameCurrency } from '@/context/GameCurrencyContext';
import { LOGOUT_UNDO_MS } from '@/lib/wallet-constants';

export function useLogoutWithUndo(): () => void {
  const router = useRouter();
  const { username, balance, isSignedIn, beginLogout, undoLogout } = useGameCurrency();

  return () => {
    if (!isSignedIn) return;

    const snapshot = { name: username, amount: balance };
    beginLogout();
    router.replace('/');

    toast.success('Signed out — guest trial active', {
      closeButton: true,
      description: <>{snapshot.name}&apos;s wallet (<CreditAmount amount={snapshot.amount.toFixed(2)} />) is saved in MongoDB.</>,
      action: {
        label: 'Undo',
        onClick: () => {
          undoLogout();
          toast.success(`Welcome back, ${snapshot.name}`, {
            description: <><CreditAmount amount={snapshot.amount.toFixed(2)} /> at sign-out.</>,
          });
        },
      },
      duration: LOGOUT_UNDO_MS,
    });
  };
}
