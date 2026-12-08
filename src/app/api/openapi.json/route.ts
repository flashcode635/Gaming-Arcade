import { apiDocsEnabled, openApiSpec } from '@/lib/openapi';

export const runtime = 'nodejs';

export async function GET() {
  if (!apiDocsEnabled) return new Response('Not found', { status: 404 });
  return Response.json(openApiSpec, { headers: { 'Cache-Control': 'no-store' } });
}
