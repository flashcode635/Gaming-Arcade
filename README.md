# NeonArcade

NeonArcade is a six-game browser arcade built with Next.js 16, React 19, TypeScript, and Tailwind CSS 4. Guests start with **50 virtual credits** and keep their balance in the browser. New accounts start with **100 credits** and share a MongoDB-backed wallet across all six games.

## Run locally

Use Node.js 24.x and npm. From the repository root, install the locked dependencies and start the development server. Installation also generates Prisma Client.

```sh
npm ci
npm run dev
```

Open [the arcade](http://localhost:3000/arcade) to play as a guest. Guest play works without a database. Press `Ctrl+K` or `Cmd+K` to search for games and navigate between pages.

### Enable accounts and saved rounds

Signup, login, and signed-in play require MongoDB with transaction support. Use MongoDB Atlas or a local replica set.

1. Copy [example.env](./example.env) to `.env` in the repository root.
2. Set `MONGODB_URI` to your development deployment’s connection string. Both the app and the Prisma CLI select the database named `neon-arcade`, even if the URI names a different database.
3. Validate the schema and create its collections and indexes on that deployment.

   ```sh
   npm run db:validate
   npm run db:push
   ```

4. Start or restart `npm run dev`, then [create an account](http://localhost:3000/signup) or [sign in](http://localhost:3000/login).

## Games and credits

| Game | Entry cost | How it plays |
| --- | --- | --- |
| [Plinko](http://localhost:3000/arcade/plinko) | 1 credit per drop | The ball lands in one of nine slots paying 0.25× to 5× the stake. |
| [Snake](http://localhost:3000/arcade/snake) | 1 credit per run | Collect apples for 0.25 credits each while avoiding walls and your tail. |
| [Memory Match](http://localhost:3000/arcade/memory) | Free | Find all eight pairs in as few moves as possible. |
| [Minesweeper](http://localhost:3000/arcade/minesweeper) | 1–8 credits in Basic, 1–20 in Advanced | Each safe gem adds one fifth of the stake to the cash-out amount. Hitting a mine ends the round with no payout. |
| [Sudoku](http://localhost:3000/arcade/sudoku) | 1 credit per puzzle | Solve the timed puzzle to earn 5 credits. |
| [Tic-Tac-Toe](http://localhost:3000/arcade/tictactoe) | 1 credit against the AI, free for two players | Against the AI, a win pays 2 credits and a draw refunds the entry. |

Plinko’s [engine](./src/engine/plinkoEngine.ts) defines the slot probabilities and multipliers. Together they give an expected payout of 0.9525 credits per one-credit drop.

## Wallets and API

Guest rounds run locally, and IndexedDB stores the guest balance. For signed-in players, the server validates each move against the stored round and commits the round, balance change, and ledger entries in one MongoDB transaction. Wallets use integer units, with 100 units per credit. An existing account with a legacy balance keeps that balance when its wallet is first created.

| Endpoint | Purpose |
| --- | --- |
| `/api/auth/signup`, `/api/auth/login` | Create an account or sign in and receive a player token. |
| `/api/auth/check`, `/api/auth/balance` | Check username availability or read the authenticated player’s balance. |
| `POST /api/play` | Start or advance a signed-in round using a bearer token and a per-action request key. |
| `/api/plinko/drop`, `/api/plinko/state`, `/api/plinko/reset` | Settle a drop, read recent rounds, or reset the board display. Saved rounds survive a display reset. |

Explore the [Swagger UI](http://localhost:3000/api/docs) or read the [OpenAPI JSON](http://localhost:3000/api/openapi.json) on the running development server. To expose these routes in production, set `ENABLE_API_DOCS=true`.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server on port 3000. |
| `npm run lint` | Run ESLint. |
| `npm test` | Run the Vitest suite. Database integration tests are opt-in. |
| `node --test src/engine/plinkoEngine.test.mjs` | Run the separate Plinko affordability test. |
| `npm run test:mongo` | Run API integration tests against the configured MongoDB deployment. |
| `npm run build` | Build the standalone Next.js server and copy its static and public assets. |
| `npm start` | Serve the standalone build. This script invokes Bun, which must be on your PATH. |

For `test:mongo`, follow the account setup steps against a dedicated test deployment. The suite retains the accounts it creates and prints their unique username prefix.

## Where to make changes

| Location | Contents |
| --- | --- |
| [Game registry](./src/lib/games.ts) | Cabinet names, slugs, artwork, and descriptions used by the landing page and arcade hub. |
| [Game components](./src/components/games) and [Sudoku](./src/components/sudoku) | Game interfaces and client-side play. |
| [Server game logic](./src/lib/play) | Move validation, round persistence, and wallet settlement. |
| [API routes](./src/app/api) | Account, game, and API documentation endpoints. |
| [Prisma schema](./prisma/schema.prisma) | Accounts, wallets, ledger entries, and the round collection for each game. |
| [Tests](./tests) | Wallet, play API, and MongoDB integration coverage. |
