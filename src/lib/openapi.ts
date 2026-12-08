/**
 * OpenAPI 3.0 description of the arcade API.
 * Served at /api/openapi.json, rendered by Swagger UI at /api/docs.
 * Keep in sync with the route handlers under src/app/api.
 */

/** Docs are on in dev; in production only when ENABLE_API_DOCS=true. */
export const apiDocsEnabled =
  process.env.NODE_ENV !== 'production' || process.env.ENABLE_API_DOCS === 'true';

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const err = (description: string) => ({
  description,
  content: { 'application/json': { schema: ref('Error') } },
});
const json = (schema: object, description = 'OK') => ({
  description,
  content: { 'application/json': { schema } },
});
const secured = [{ bearerAuth: [] }];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Neon Arcade API',
    version: '0.2.1',
    description:
      'Server-authoritative arcade backend. Balances are in credits (1 credit = 100 wallet units). ' +
      'Log in or sign up, copy the returned `token`, and press **Authorize**.\n\n' +
      '**Money safety:** retrying a start or the latest move with its original key returns ' +
      'the saved public view without a second charge. Older move sequences are rejected.',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Auth', description: 'Sign up, log in, balance' },
    { name: 'Play', description: 'Unified game endpoint (stake, moves, settlement)' },
    { name: 'Plinko', description: 'Plinko helpers' },
  ],
  paths: {
    '/api/auth/check': {
      get: {
        tags: ['Auth'],
        summary: 'Is a username available?',
        parameters: [
          { name: 'username', in: 'query', required: true, schema: { type: 'string', example: 'neon_rider' } },
        ],
        responses: {
          200: json({
            type: 'object',
            properties: {
              ok: { type: 'boolean' },
              available: { type: 'boolean' },
              error: { type: 'string', enum: ['INVALID_FORMAT', 'CHECK_UNAVAILABLE'] },
            },
          }),
        },
      },
    },
    '/api/auth/signup': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account (starts with the signup bonus)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('Credentials') } },
        },
        responses: {
          200: json(ref('AuthSuccess')),
          400: err('Invalid username (3-20 chars, letters/numbers/_) or password (min 6)'),
          409: err('Username already taken'),
          500: err('Server error'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a 30-day bearer token',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: ref('Credentials') } },
        },
        responses: {
          200: json(ref('AuthSuccess')),
          400: err('Missing username or password'),
          401: err('Invalid username or password'),
          500: err('Server error'),
        },
      },
    },
    '/api/auth/balance': {
      get: {
        tags: ['Auth'],
        summary: 'Current wallet balance in credits',
        security: secured,
        responses: {
          200: json({ type: 'object', properties: { balance: { type: 'number', example: 100 } } }),
          401: err('Token missing, expired or invalid'),
        },
      },
    },
    '/api/play': {
      post: {
        tags: ['Play'],
        summary: 'Start a round or make a move',
        description:
          'Omit `runId` to **start** a round (the stake is charged here). Send `runId` + `sequence` to ' +
          '**move**. Payouts are credited in the same transaction as the state change.\n\n' +
          'Per-game `input`:\n' +
          '- `minesweeper` start `{ bet, mode? }` (bet 1-8, or 1-20 when mode=advanced) · move `{ cell }` or `{ cashOut: true }`\n' +
          '- `memory` start `{}` (free) · move `{ card }`\n' +
          '- `tictactoe` start `{ mode: "ai" | "pvp" }` (pvp is free) · move `{ cell }`\n' +
          '- `sudoku` start `{ difficulty: "easy" | "medium" | "hard" }` · move `{ row, col, value }`, `{ undo: true }` or `{ pause: true | false }`\n' +
          '- `snake` start `{}` · move `{ directions: ["UP", ...] }` (max 512)\n' +
          '- `plinko` start `{}` — settles immediately in one call',
        security: secured,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: ref('PlayRequest'),
              examples: {
                startSnake: { summary: 'Start snake', value: { game: 'snake', key: 'req-0001', input: {} } },
                moveSnake: {
                  summary: 'Snake move',
                  value: {
                    game: 'snake',
                    key: 'req-0002',
                    runId: '64b7f0c2a1b2c3d4e5f60718',
                    sequence: 0,
                    input: { directions: ['RIGHT', 'RIGHT', 'DOWN'] },
                  },
                },
                dropPlinko: { summary: 'Plinko drop', value: { game: 'plinko', key: 'drop-0001' } },
              },
            },
          },
        },
        responses: {
          200: json(ref('PlayResponse')),
          400: err('Invalid move, unknown game, or stale `sequence`'),
          401: err('Token missing, expired or invalid'),
          402: err('Insufficient credits'),
          503: err('Could not save this move — safe to retry with the same `key`'),
        },
      },
    },
    '/api/plinko/drop': {
      post: {
        tags: ['Plinko'],
        summary: 'Drop a plinko ball (wrapper over /api/play)',
        description: 'Idempotency key comes from the `Idempotency-Key` header, or `roundId` in the body.',
        security: secured,
        parameters: [{ name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' } }],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { type: 'object', properties: { roundId: { type: 'string', example: 'drop-0001' } } },
            },
          },
        },
        responses: {
          200: json({
            type: 'object',
            properties: {
              ok: { type: 'boolean' },
              balance: { type: 'number' },
              round: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  slotIndex: { type: 'integer' },
                  multiplier: { type: 'number' },
                  path: { type: 'array', items: { type: 'string', enum: ['L', 'R'] } },
                  bet: { type: 'number' },
                  payout: { type: 'number' },
                },
              },
            },
          }),
          400: err('Invalid request'),
          401: err('Token missing, expired or invalid'),
          402: err('Insufficient credits'),
        },
      },
    },
    '/api/plinko/state': {
      get: {
        tags: ['Plinko'],
        summary: 'Last 10 completed plinko rounds',
        security: secured,
        responses: {
          200: json({
            type: 'object',
            properties: {
              ok: { type: 'boolean' },
              rounds: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    createdAt: { type: 'string', format: 'date-time' },
                    slotIndex: { type: 'integer' },
                    multiplier: { type: 'number' },
                    bet: { type: 'number' },
                    payout: { type: 'number' },
                  },
                },
              },
            },
          }),
          401: json({ type: 'object', properties: { ok: { type: 'boolean', example: false } } }, 'Unauthorized'),
        },
      },
    },
    '/api/plinko/reset': {
      post: {
        tags: ['Plinko'],
        summary: 'Cosmetic board reset (persisted rounds are never deleted)',
        responses: { 200: json({ type: 'object', properties: { ok: { type: 'boolean' } } }) },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', description: 'Token from /api/auth/login or /signup' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { ok: { type: 'boolean', example: false }, error: { type: 'string' } },
      },
      Credentials: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', minLength: 3, maxLength: 20, pattern: '^[A-Za-z0-9_]+$' },
          password: { type: 'string', minLength: 6, maxLength: 72, format: 'password' },
        },
      },
      AuthSuccess: {
        type: 'object',
        properties: {
          ok: { type: 'boolean', example: true },
          token: { type: 'string' },
          user: { type: 'object', additionalProperties: true },
          balance: { type: 'number', example: 100 },
        },
      },
      PlayRequest: {
        type: 'object',
        required: ['game', 'key'],
        properties: {
          game: { type: 'string', enum: ['plinko', 'sudoku', 'tictactoe', 'snake', 'memory', 'minesweeper'] },
          key: {
            type: 'string',
            pattern: '^[\\w-]{1,64}$',
            description: 'Idempotency key, unique per action. Same key = same result, never a double charge.',
          },
          input: { type: 'object', additionalProperties: true, description: 'Game-specific input' },
          runId: { type: 'string', pattern: '^[a-f0-9]{24}$', description: 'Round id; omit to start a round' },
          sequence: { type: 'integer', description: 'Last sequence you received; required when moving' },
          previousRunId: {
            type: 'string',
            pattern: '^[a-f0-9]{24}$',
            description: 'When starting, marks that unfinished round ABANDONED (stake is forfeited)',
          },
        },
      },
      PlayResponse: {
        type: 'object',
        additionalProperties: true,
        description: 'Game-specific view fields (board, food, mines, ...) are merged in.',
        properties: {
          runId: { type: 'string' },
          balance: { type: 'number', description: 'Balance in credits after this call' },
          sequence: { type: 'integer' },
        },
      },
    },
  },
} as const;
