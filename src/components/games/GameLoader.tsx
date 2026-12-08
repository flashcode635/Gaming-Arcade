import { GAMES, type GameType } from '@/lib/games';
import { GAME_ICONS } from './iconMap';

export default function GameLoader({ game }: { game?: GameType }) {
  const Icon = game ? GAME_ICONS[game] : GAME_ICONS.tictactoe;
  return (
    <div role="status" className="grid min-h-[55vh] place-content-center justify-items-center gap-4 text-emerald-300">
      <span aria-hidden="true" className="motion-safe:animate-pulse"><Icon className="h-12 w-12" /></span>
      <span>Loading {game ? GAMES[game].name : 'game'}…</span>
    </div>
  );
}
