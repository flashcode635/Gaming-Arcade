# Architecture

## Routes

Neon Arcade uses the Next.js App Router. API handlers live under [`src/app/api`](src/app/api), and pages live under [`src/app`](src/app).

### API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api` | Returns a “Hello, world!” response. |
| `GET` | `/api/auth/check` | Checks whether the username supplied in the `username` query parameter is available. |
| `POST` | `/api/auth/signup` | Creates a player account. |
| `POST` | `/api/auth/login` | Validates login credentials. |
| `GET` | `/api/auth/balance` | Reads the authenticated player’s wallet. |
| `POST` | `/api/play` | Starts a signed-in game or validates its next move and settles earned credits. |
| `GET` | `/api/plinko/state` | Gets the current Plinko state. |
| `POST` | `/api/plinko/drop` | Processes a Plinko drop. |
| `POST` | `/api/plinko/reset` | Acknowledges a cosmetic board reset. |

### Database verification, 3 December 2026

Signup previously wrote an account, gameplay updated a browser wallet, and logout copied the browser total into the legacy user record. Plinko wrote its history to a local JSON file. The authenticated gameplay endpoints now commit wallet and game records to MongoDB during play.

| Check | Observed result |
| --- | --- |
| Database configuration | Prisma validated the schema. The configured database responded to a ping and contained the wallet, ledger, game-run and replay indexes. |
| Signed-in writes | Temporary-account API checks exercised all six games. They covered signup, charges, payouts, an illegal move, a repeated Plinko request, round history and the restored login balance. The wallet balance equaled the sum of its ledger entries. |
| Sudoku settlement | A live test submitted individual moves for a server-generated puzzle and received the reward after its final correct cell. |
| Browser integration | A production-build browser test completed signup, started Memory, flipped a card, dropped a Plinko ball and restored the settled wallet on reload. Guest Plinko completed with zero API requests. |

The verification accounts and their related records were removed. The checks used the configured database and a locally served application. They did not measure production latency.

### Page URLs

| Path | Page |
| --- | --- |
| `/` | Home |
| `/arcade` | Arcade hub |
| `/login` | Login |
| `/signup` | Sign up |
| `/settings` | Settings |
| `/arcade/plinko` | Plinko |
| `/arcade/snake` | Snake |
| `/arcade/memory` | Memory Match |
| `/arcade/minesweeper` | Minesweeper |
| `/arcade/sudoku` | Sudoku |
| `/arcade/tictactoe` | Tic-Tac-Toe |

The six game URLs share the [`/arcade/[game]` page](src/app/arcade/%5Bgame%5D/page.tsx).

### Permanent redirects

These redirects are configured in [`next.config.ts`](next.config.ts).

| From | To |
| --- | --- |
| `/plinko` | `/arcade/plinko` |
| `/snake` | `/arcade/snake` |
| `/memory` | `/arcade/memory` |
| `/minesweeper` | `/arcade/minesweeper` |
| `/sudoku` | `/arcade/sudoku` |
| `/tictactoe` | `/arcade/tictactoe` |
