# NeonArcade

NeonArcade is a browser-based mini-games hub built with Next.js and
TypeScript. It brings six quick games together in a neon-inspired arcade
interface, with a shared credits balance, player name, responsive layouts, and
light/dark theme controls.

## Games

Every game costs **$1 per turn** from the in-game balance.

| Game | Route | Description | Difficulty |
| --- | --- | --- | --- |
| Plinko | [`/arcade/plinko`](http://localhost:3000/arcade/plinko) | Drop the ball — the server decides the fate, the client replays the path. | Hard |
| Sudoku | [`/arcade/sudoku`](http://localhost:3000/arcade/sudoku) | Solve a classic number puzzle. | Medium |
| Tic-Tac-Toe | [`/arcade/tictactoe`](http://localhost:3000/arcade/tictactoe) | Play against the AI or a friend. | Easy |
| Snake | [`/arcade/snake`](http://localhost:3000/arcade/snake) | Apples keep spawning until you lose — or cover the whole board to win. | Medium |
| Memory Match | [`/arcade/memory`](http://localhost:3000/arcade/memory) | Match pairs and test your memory. | Easy |
| Minesweeper | [`/arcade/minesweeper`](http://localhost:3000/arcade/minesweeper) | Find the gems without hitting a mine. | Hard |

## Features

- Product landing page at `/` introducing the arcade
- Signup/login (MongoDB) redirects straight into the arcade hub at `/arcade`
- Guest trial mode — play without an account with a fixed `$50` balance
- Signed-up players start with a `$100` bonus; balances persist in IndexedDB
- Six playable mini-games from one arcade dashboard with per-turn credit deductions
- Player name shown in the top bar and game navigation
- Command menu (`Cmd/Ctrl+K`), shortcut hints, undo toasts, skeleton loaders,
  view transitions, and other UX polish — all respecting `prefers-reduced-motion`
- Responsive design for desktop and mobile screens
- Neon arcade visual system with animated background effects
- Light and dark theme toggle
- Type-safe routes and components with TypeScript

## Tech stack

- [Next.js](https://nextjs.org/) 16 with the App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Three.js for the animated arcade background
- ESLint-free project scripts focused on type-checking and production builds

## Getting started

### Prerequisites

- Node.js 18.18 or newer (or Bun 1.x)
- npm or Bun
- MongoDB (optional — see below)

### Installation

```bash
bun install   # or: npm install
```

### Run the development server

```bash
bun run dev   # or: npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### MongoDB Atlas and Prisma

Set `MONGODB_URI` in `.env` to your Atlas connection string. The app and Prisma
CLI use the `neon-arcade` database. For local development, a MongoDB replica
set can be configured through the same variable.

Dependency installation generates Prisma Client. The user model lives in
[`prisma/schema.prisma`](./prisma/schema.prisma). Run `npm run db:validate` to
validate the schema. For a new database, run `npm run db:push` against the
intended deployment to create the account, wallet, game-run and ledger indexes before accepting signups.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Create an optimized production build |
| `npm start` | Serve the production build on port 3000 |
| `npm run lint` | Run ESLint over the project |

## Project structure

```text
src/
├── app/                  # App Router pages, global styles, and API routes
│   ├── api/auth/         # signup / login / check / balance (MongoDB)
│   ├── api/play/         # authenticated game moves and wallet settlement
│   ├── api/plinko/       # drop / state / reset — server-authoritative backend
│   ├── api/docs/         # Swagger UI (dev, or ENABLE_API_DOCS=true in prod)
│   ├── api/openapi.json/ # OpenAPI spec (src/lib/openapi.ts)
│   ├── arcade/           # hub at /arcade + games at /arcade/[game]
│   ├── login/  signup/   # auth screens
│   └── settings/
├── assets/svg/           # Reusable game and interface icons
├── components/           # Landing, arcade hub, auth, games, navigation, providers
├── context/              # Theme, guest wallet and signed-in wallet display
├── engine/               # Shared game math (Plinko odds, paths, geometry)
├── hooks/                # Per-game client controllers and UX helpers
└── lib/                  # MongoDB client, IndexedDB stores, shared utilities
```

## Notes

Guests play locally. Signed-in players use a MongoDB wallet. Signup creates the wallet and its opening ledger entry together. On first authenticated access, an older account opens its wallet with its recorded legacy balance. Existing browser-only sessions need a fresh login.

Signed-in clients send a bearer token and a per-action request key. The server checks ownership, validates the move against its stored game state, and commits the run, wallet changes and ledger entries in a MongoDB transaction. Plinko also stores its replay path. Snake batches movement between apples, collisions and periodic checkpoints. The UI receives the committed balance in the action response.

### Plinko

Signed-in drops settle on the server before the ball animation begins. Recent rounds are read from MongoDB. Reset clears the board display. Guest drops and guest history stay in the browser.

### Odds & house edge

The slot probabilities live in one table (`SLOT_PROBABILITIES` in
`plinkoEngine.ts`) and are explicit now, instead of emerging from physics:

| Slot | 5x | 1.5x | 1.25x | 0.5x | 0.25x |
| --- | --- | --- | --- | --- | --- |
| Probability (each) | 2% | 6.5% | 12.5% | 20% | 18% (center) |

Expected return per $1 bet: **0.9525** (RTP 95.25%, ~4.75% house edge). Tune
the table to adjust the economy — the UI needs no changes.
