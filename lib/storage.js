export const hasStore = env => Boolean(env.BLOB_STORE_ID || env.BLOB_READ_WRITE_TOKEN);

// Vercel Functions accept bodies up to 4.5 MB. There is no editorial word count.
const maxRequestBytes = 4_500_000;

// A private Blob store is optional. The client never sends a readable message or a key.
export function letterHandler(storage) {
  return async function handle(request, response) {
    response.setHeader('Cache-Control','private, no-store');
    response.setHeader('X-Content-Type-Options','nosniff');
    const fail = status => response.status(status).end();
    const slug = request.query.slug;
    try {
      if (request.method === 'GET' && slug !== undefined) {
        if (typeof slug !== 'string' || !/^[a-f0-9]{32}$/.test(slug)) return fail(404);
        if (!storage) return fail(503);
        const file = await storage.get('letters/v1/'+slug, {access:'private'});
        if (!file || file.statusCode !== 200) return fail(404);
        const bytes = await new Response(file.stream).arrayBuffer();
        response.setHeader('Content-Type','application/octet-stream');
        return response.status(200).end(Buffer.from(bytes));
      }
      if (request.method !== 'POST' || slug !== undefined) return fail(405);
      if (request.headers['content-type'] !== 'application/octet-stream') return fail(415);
      const site = request.headers['sec-fetch-site'];
      if (site && site !== 'same-origin') return fail(403);
      if (Number(request.headers['content-length']) > maxRequestBytes) return fail(413);
      const data = request.body;
      if (!Buffer.isBuffer(data) || data.length < 64) return fail(400);
      if (data.length > maxRequestBytes) return fail(413);
      if (!storage) return fail(503);
      const id = crypto.randomUUID().replaceAll('-','');
      await storage.put('letters/v1/'+id, data, {
        access:'private', allowOverwrite:false, addRandomSuffix:false,
        contentType:'application/octet-stream'
      });
      return response.status(201).json({slug:id});
    } catch {
      return fail(503);
    }
  };
}
