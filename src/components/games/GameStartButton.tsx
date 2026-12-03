import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export default function GameStartButton({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all sm:px-6 sm:py-3 sm:text-base',
        'enabled:cursor-pointer enabled:bg-[#008844] enabled:text-white enabled:hover:opacity-90',
        'disabled:cursor-not-allowed disabled:border disabled:border-gray-700 disabled:bg-gray-800 disabled:text-gray-500',
        className,
      )}
      {...props}
    />
  );
}
