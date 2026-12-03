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
| `POST` | `/api/auth/balance` | Updates a player’s balance. |
| `GET` | `/api/plinko/state` | Gets the current Plinko state. |
| `POST` | `/api/plinko/drop` | Processes a Plinko drop. |
| `POST` | `/api/plinko/reset` | Resets the Plinko state. |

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
