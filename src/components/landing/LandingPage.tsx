'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GAME_ICONS } from '@/components/games/iconMap';
import { GAMES, GAME_ORDER, isGameType, type GameType } from '@/lib/games';
import { useGameCurrency } from '@/context/GameCurrencyContext';
import PlinkoIcon from './plinkoicon';

const GAME_CARD_OFFSETS: Record<GameType, { x: number; y: number; rotation: number }> = {
  plinko: { x: 264, y: -490, rotation: -8 },
  snake: { x: -132, y: -391, rotation: 7 },
  memory: { x: -396, y: -391, rotation: -6 },
  minesweeper: { x: -132, y: -589, rotation: 8 },
  sudoku: { x: -396, y: -589, rotation: -7 },
  tictactoe: { x: 264, y: -787, rotation: 6 },
};

const FEATURES = [
  {
    title: 'One wallet, six games',
    body: 'A single coin balance follows you from Plinko to Snake. Win in one game, spend it in another.',
    accent: '#00ff88',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-6 h-6">
        <rect x="2.5" y="6" width="19" height="13" rx="3" />
        <path d="M2.5 10h19" />
        <circle cx="17" cy="14.5" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    title: 'Provably fair drops',
    body: 'Plinko outcomes are sealed server-side with a weighted CSPRNG — the client only replays the returned path.',
    accent: '#00e5ff',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-6 h-6">
        <path d="M12 2.5 20 6v6c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V6l8-3.5z" />
        <path d="m9 12 2 2 4-4.5" />
      </svg>
    ),
  },
  {
    title: 'Zero installs',
    body: 'Everything runs in your browser — open the arcade and you are playing in seconds, on desktop or phone.',
    accent: '#f472b6',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-6 h-6">
        <path d="M13 2 4.5 13.5h6L11 22l8.5-11.5h-6L13 2z" fill="currentColor" fillOpacity="0.15" />
        <path d="M13 2 4.5 13.5h6L11 22l8.5-11.5h-6L13 2z" />
      </svg>
    ),
  },
  {
    title: 'Your coins, kept safe',
    body: 'Accounts are stored in MongoDB with scrypt-hashed passwords; the wallet syncs locally in IndexedDB.',
    accent: '#fbbf24',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-6 h-6">
        <rect x="4" y="10" width="16" height="10" rx="2.5" />
        <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
        <circle cx="12" cy="15" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Create your account',
    body: 'Pick a player name and you are in. Prefer to look around first? Take the $50 guest trial — no account needed.',
    accent: '#00ff88',
  },
  {
    n: '02',
    title: 'Get your coins',
    body: 'Every new account lands $100 free coins on the shared wallet. Guests start with $50 trial credits.',
    accent: '#00e5ff',
  },
  {
    n: '03',
    title: 'Play and climb',
    body: 'Every game costs $1 a turn and pays back its own way. Cash in, chase the multipliers, brag on the leaderboard.',
    accent: '#f472b6',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { username, isAuthLoaded } = useGameCurrency();
  const signedIn = isAuthLoaded && username !== 'Player';
  const bentoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (signedIn) router.replace('/arcade');
  }, [router, signedIn]);

  useLayoutEffect(() => {
    const bento = bentoRef.current;
    if (!bento) return;

    gsap.registerPlugin(ScrollTrigger);

    const media = gsap.matchMedia();
    media.add(
      {
        isDesktop: '(min-width: 821px)',
        isMobile: '(max-width: 820px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      ({ conditions }) => {
        if (conditions?.reduceMotion) return;

        const isMobile = Boolean(conditions?.isMobile);
        const cards = Array.from(bento.querySelectorAll<HTMLElement>(':scope > article')).flatMap((card) => {
          const gameId = card.dataset.gameId;
          if (!gameId || !isGameType(gameId)) return [];
          return [{ card, offset: GAME_CARD_OFFSETS[gameId] }];
        });
        const cardElements = cards.map(({ card }) => card);

        gsap.fromTo(
          cardElements,
          {
            x: (index) => isMobile ? 0 : cards[index].offset.x,
            y: (index) => cards[index].offset.y,
            rotation: (index) => cards[index].offset.rotation,
            scale: 0.3,
            autoAlpha: 0,
          },
          {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 1,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: {
              trigger: bento,
              start: 'top 85%',
              end: () => `top ${Math.max(0, (window.innerHeight - bento.offsetHeight) / 2)}px`,
              scrub: 0.8,
            },
          },
        );
      },
      bento,
    );

    return () => media.revert();
  }, []);

  return (
    <div className="md:min-h-screen max-h-fit flex flex-col relative">
      {/* ------------------------------- nav ------------------------------- */}
      <nav className=" z-50 bg-black/70 backdrop-blur-md border-b border-green-500/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            {/* <span className="w-9 h-9 rounded-xl bg-linear-to-br from-green-500 to-emerald-700 flex items-center justify-center text-black font-black neon-glow">
              N
            </span> */}
            <span className="font-display font-bold text-lg uppercase tracking-widest text-white">
              <span className="neon-text">Neon</span> <span className="neon-text-cyan">Arcade</span>
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
            <a href="#games" className="inline-flex items-center min-h-11 hover:text-green-400 transition-colors">Games</a>
            <a href="#how" className="inline-flex items-center min-h-11 hover:text-green-400 transition-colors">How it works</a>
            <a href="#why" className="inline-flex items-center min-h-11 hover:text-green-400 transition-colors">Why Neon</a>
          </div>
          <div className="flex items-center gap-2">
            {signedIn ? (
              <Link
                href="/arcade"
                className="inline-flex items-center min-h-11 px-4 py-2 rounded-xl bg-linear-to-r from-green-500 to-emerald-700 text-black font-bold text-sm hover:opacity-90 transition-opacity"
              >
                Enter arcade
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center min-h-11 px-3.5 py-2 rounded-xl text-zinc-300 hover:text-white text-sm font-semibold transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center min-h-11 px-4 py-2 rounded-xl bg-linear-to-r from-green-500 to-emerald-700 text-black font-bold text-sm hover:opacity-90 transition-opacity"
                >
                  Sign up free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* ------------------------------- hero ------------------------------ */}
      <header className="relative z-10 lg:h-[85vh]">
        <div className="mx-auto max-w-280 px-6 pb-6 pt-8 text-center sm:pb-6 sm:pt-8 lg:pb-8 lg:pt-10 xl:pb-12 xl:pt-18">
          {/* <span className="mb-7 inline-flex items-center rounded-full border border-[#1d2b23] bg-[#0b130f] px-4 py-2 font-mono text-xs font-medium text-[#3df5a0]">
            6 games · 1 shared wallet
          </span> */}
          <h1 className="mx-auto max-w-5xl font-display text-4xl font-bold leading-[1.02] tracking-[-0.03em] text-[#eafff4] sm:text-6xl lg:text-[69px] xl:text-[84px]">
            Play. Win coins.
            <br />
            <span className="bg-linear-to-r from-[#3df552] to-[#07d548] bg-clip-text text-transparent">
              Climb the board.
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-140 text-base leading-relaxed text-[#9db3a6] sm:text-[17px]">
            A browser playground of six quick games, all running on one coin wallet. Sign up for{' '}
            <strong className="font-semibold text-[#eafff4]">$100 free coins</strong> or jump in
            with the <strong className="font-semibold text-[#eafff4]">$50 guest trial</strong>.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/signup"
              className="inline-flex min-h-14 items-center justify-center rounded-[14px] bg-[#3df5a0] px-6 py-3.5 font-display font-bold text-[#04150c] shadow-[0_0_32px_#3df5a055] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#7be8ff]"
            >
              Create free account
            </Link>
            <Link
              href="/arcade"
              className="inline-flex min-h-14 items-center justify-center rounded-[14px] border border-[#2a4a3a] px-6 py-3.5 font-display font-semibold text-[#eafff4] transition-colors hover:bg-[#0b130f] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#7be8ff]"
            >
              Try as guest
            </Link>
          </div>
          {/* <p className="mt-5 text-[13px] text-[#9db3a6]">
            No credit card. No downloads. Your name, your coins, your board.
          </p> */}
        </div>
      </header>   

      {/* --------------------------- how it works -------------------------- */}
      <section id="how" className="border-y border-white/5 bg-dark-card/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight text-center">
            From zero to <span className="neon-text-cyan text-cyan-200">first win</span> in three steps
          </h2>
          <div className="grid md:grid-cols-3 gap-4 sm:gap-6 mt-10">
            {STEPS.map((step) => (
              <div
                key={step.n}
                className="relative bg-dark-card/60 border border-white/10 rounded-2xl p-6"
              >
                <span
                  className="font-mono font-black text-4xl"
                  style={{ color: step.accent, textShadow: `0 0 18px ${step.accent}66` }}
                >
                  {step.n}
                </span>
                <h3 className="text-white font-display font-semibold text-lg mt-3">{step.title}</h3>
                <p className="text-zinc-500 text-sm mt-2 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

 {/* ------------------------------ games ------------------------------ */}
      <section
        id="games"
        aria-label="Choose one of six arcade games"
        className="mx-auto w-full max-w-280 px-6 pb-10"
      >
        <h2 className="text-2xl font-bold text-[#eafff4] font-mono text-center p-3 md:p-6"> Top Games in Arcade </h2>
        <div ref={bentoRef} className="landing-bento">
          {GAME_ORDER.map((id) => {
            const game = GAMES[id];
            const Icon = GAME_ICONS[id];

            return (
              <article key={id} className={id} data-game-id={id}>
                <Link
                  href={`/arcade/${id}`}
                  aria-label={`${game.name}: ${game.tagline} ${game.payout}`}
                  className="relative"
                >
                  {id === 'plinko' ? (
                    <div className="flex h-full items-center justify-between gap-5">
                      <div className="min-w-0">
                        <span className="inline-flex rounded-full bg-[#3df5a0] px-2.5 py-1 font-mono text-[10px] font-bold text-[#04150c]">
                          Up to 10x
                        </span>
                        <h2 className="mt-3 font-display text-[28px] font-bold text-[#eafff4]">
                          {game.name}
                        </h2>
                        <p className="mt-1.5 text-xs text-[#9db3a6]">{game.tagline}</p>
                      </div>
                      <PlinkoIcon size={128} className="h-auto w-32 shrink-0" aria-hidden="true" />
                    </div>
                  ) : id === 'tictactoe' ? (
                    <div className="flex h-full items-center justify-between gap-5">
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-bold text-[#eafff4]">
                          {game.name}
                        </h2>
                        <p className="mt-2 text-sm text-[#9db3a6]">{game.tagline}</p>
                        <p className="mt-4 font-mono text-xs font-medium text-[#3df5a0]">
                          2x per win
                        </p>
                      </div>
                     <svg
                        viewBox="0 0 120 120"
                        className="h-24 w-24 shrink-0 text-[#3df5a0] sm:h-28 sm:w-28"
                        fill="none"
                        aria-hidden="true"
                      >
                        {/* Grid lines */}
                        <path d="M40 8V112M80 8V112M8 40H112M8 80H112" stroke="#2a4a3a" strokeWidth="3" />

                        {/* Existing X (Top-Left) */}
                        <path d="m15 15 18 18m0-18L15 33" stroke="currentColor" strokeLinecap="round" strokeWidth="4" />

                        {/* Added X (Bottom-Right) */}
                        <path d="m87 87 18 18m0-18-18 18" stroke="currentColor" strokeLinecap="round" strokeWidth="4" />

                        {/* Existing O (Center) */}
                        <circle cx="60" cy="60" r="11" stroke="#7be8ff" strokeWidth="4" />

                        {/* Added O (Bottom-Left) */}
                        <circle cx="24" cy="96" r="11" stroke="#7be8ff" strokeWidth="4" />
                    </svg>
                    </div>
                  ) : (
                    <div className="relative flex min-h-0 flex-1 flex-col pr-7">
                      <span
                        className="pointer-events-none absolute -right-7 top-1/2 -translate-y-1/2 opacity-[0.14]"
                        style={{ color: id === 'minesweeper' || id === 'sudoku' ? '#7be8ff' : '#3df5a0' }}
                        aria-hidden="true"
                      >
                        <Icon className="h-20 w-20" />
                      </span>
                      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-start">
                        <h2 className="font-display text-[22px] font-semibold leading-tight text-[#eafff4]">
                          {game.name}
                        </h2>
                        <p className="mt-1.5 text-sm text-[#9db3a6]">{game.tagline}</p>
                        <span className="mt-auto pt-4 font-mono text-xs font-medium text-[#3df5a0]">
                          {game.payout}
                        </span>
                      </div>
                    </div>
                  )}
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      
      {/* ----------------------------- features ---------------------------- */}
      <section id="why" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight text-center">
          Built like a real arcade, <span className="neon-text text-green-100">not a toy</span>
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 sm:gap-5 mt-10">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="flex gap-4 bg-dark-card/60 border border-white/10 rounded-2xl p-6 card-hover"
            >
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `${feature.accent}1a`, color: feature.accent }}
              >
                {feature.icon}
              </span>
              <div>
                <h3 className="text-white font-display font-semibold">{feature.title}</h3>
                <p className="text-zinc-500 text-sm mt-1.5 leading-relaxed">{feature.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------ CTA -------------------------------- */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 w-full">
        <div className="relative overflow-hidden rounded-3xl border border-green-500/25 bg-dark-card/70 p-8 sm:p-12 text-center neon-glow">
          <div className="pointer-events-none absolute -top-24 left-1/4 w-72 h-72 rounded-full bg-green-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl" />
          <h2 className="relative z-10 font-display font-bold text-2xl sm:text-4xl text-white tracking-tight">
            Ready to ride the <span className="neon-text text-green-100">neon</span>?
          </h2>
          <p className="relative z-10 text-zinc-400 mt-3 max-w-xl mx-auto">
            Grab $100 free coins when you sign up — or take the $50 guest trial
            for a spin first. Either way, the board is waiting.
          </p>
          <div className="relative z-10 mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="px-6 py-3.5 rounded-xl bg-linear-to-r from-green-500 to-emerald-700 text-black font-bold hover:opacity-90 transition-opacity"
            >
              Sign up free
            </Link>
            <Link
              href="/arcade"
              className="px-6 py-3.5 rounded-xl border border-white/15 text-white font-semibold hover:bg-white/5 transition-colors"
            >
              Enter as guest
            </Link>
          </div>
        </div>
      </section>

      {/* ----------------------------- footer ------------------------------ */}
      <footer className="border-t border-white/5 py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-sans text-zinc-600 text-xs flex items-center gap-1.5">
            Neon Arcade: six games, one balance, endless reruns.
          </p>
          <div className="flex items-center gap-5 text-xs text-zinc-600">
            <Link href="/arcade" className="hover:text-green-400 transition-colors">Arcade</Link>
            <Link href="/signup" className="hover:text-green-400 transition-colors">Sign up</Link>
            <Link href="/login" className="hover:text-green-400 transition-colors">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
