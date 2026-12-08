import type { GamePayout } from '@/lib/games';
import NeonCoinIcon from './NeonCoinIcon';

export function CreditAmount({ amount }: { amount: number | string }) {
  return (
    <span className="whitespace-nowrap">
      <NeonCoinIcon size="1em" className="me-0.5 inline-block align-[-0.125em]" aria-hidden="true" />
      {amount}<span className="sr-only"> {Number(amount) === 1 ? 'credit' : 'credits'}</span>
    </span>
  );
}

export function GamePayoutLabel({ payout }: { payout: GamePayout }) {
  if (typeof payout === 'string') return payout;
  return <>{payout.before}<CreditAmount amount={payout.amount} />{payout.after}</>;
}
