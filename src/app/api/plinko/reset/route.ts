// Resetting the board is cosmetic. Persisted rounds and wallet entries are immutable.
export async function POST() {
  return Response.json({ ok: true });
}
