import { CreditAmount, GamePayoutLabel } from '@/components/ui/CreditAmount';
import Image from "next/image";
import Link from "next/link";
import type { GameMeta } from "../../lib/games";
import { DIFFICULTY_STYLES, GAMES } from "../../lib/games";
export default function GameCard({ game,id, locked }: { game: GameMeta, id: string, locked?: boolean }) {

return (
        <div className="mt-5">
                        
            <Link
            key={id}
            href={`/arcade/${id}`}
            aria-disabled={locked}
            tabIndex={locked ? -1 : undefined}
            onClick={(event) => {
                if (locked) event.preventDefault();
            }} 
                className="group relative backdrop-blur-xs flex h-full flex-col bg-dark-bg/50 border
                border-white/10 rounded-2xl p-5 sm:p-6 card-hover overflow-hidden"
              >
                {/* image */}
                <div className="absolute left-20 sm:left-1 md:left-20 top-0 bottom-0 w-full pointer-events-none">
                  <Image
                    src={game.image}
                    alt={game.name}
                    className="object-cover object-[10%_center] opacity-48 group-hover:opacity-59 transition-opacity"
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16.5vw"
                  />
                </div>

                {/* top accent line */}
                <div
                  className="absolute inset-x-0 top-0 h-0.5 opacity-70"
                  style={{ background: `linear-gradient(90deg, transparent, ${game.accent}, transparent)` }}
                />

                {/* content */}
                <div className="relative z-10 flex flex-1 flex-col">
                  {/* title + description */}
                  <div className="space-y-2">
                    <h3 className="font-display font-semibold text-lg text-white">
                      {game.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-zinc-500 group-hover:text-zinc-300 duration-200 line-clamp-3">
                      {game.description}
                      {game.solveReward !== undefined && <> Solve it to earn <CreditAmount amount={game.solveReward} />.</>}
                    </p>
                  </div>

                  {/* meta badges */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.75 pt-1.25 pb-1 rounded-full text-[10px] text-center leading-none font-mono font-bold uppercase tracking-wider ${DIFFICULTY_STYLES[game.difficulty]}`}
                    >
                      {game.difficulty}
                    </span>
                    <span
                      className="px-2.5 py-1.25 rounded-md text-[10px] text-center leading-none font-mono font-bold"
                      style={{ color: game.accent, background: `${game.accent}14` }}
                    >
                      <GamePayoutLabel payout={game.payout} />
                    </span>
                  </div>

                  {/* CTA pinned to bottom */}
                  <span
                    className="mt-auto pt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                    style={{ color: game.accent }}
                  >
                    Play now
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                </div>
              </Link>
                  </div>

            );
}