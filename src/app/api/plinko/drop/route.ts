import { POST as play } from '../../play/route';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const key = request.headers.get('Idempotency-Key') ?? body?.roundId;
  const response = await play(
    new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify({ game: 'plinko', key }),
    }),
  );
  if (!response.ok) return response;
  const { runId, balance, sequence, ...outcome } = await response.json();
  return Response.json({ ok: true, balance, round: { ...outcome, id: key } });
}
