"use client";

import { CreditAmount } from '@/components/ui/CreditAmount';
import { useGameCurrency } from "@/context/GameCurrencyContext";

export default function BalanceChip() {
  const { displayedBalance: balance } = useGameCurrency();
  const tone =
    balance < 10
      ? "text-red-400 border-red-500/30 bg-red-500/10"
      : balance < 30
        ? "text-yellow-400 border-yellow-500/30 bg-yellow-500/10"
        : "text-green-400 border-green-500/30 bg-green-500/10";

  return (
    <div
      className={`flex items-center gap-1.5 h-9 px-3 rounded-full border font-mono font-semibold text-sm tabular-nums ${tone}`}
      title="Wallet balance"
    >
      <CreditAmount amount={balance.toFixed(2)} />
    </div>
  );
}
