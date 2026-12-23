import { put, list, del } from '@vercel/blob';

const all = async () => (await list({ prefix: 'data/' })).blobs.sort((a, b) => (a.pathname < b.pathname ? -1 : 1));

// GET is served as /site-data.js (see vercel.json)
export async function GET() {
  let json = 'null';
  try {
    const last = (await all()).pop();
    if (last) json = await (await fetch(last.url)).text();
  } catch (e) { console.error(e); }
  return new Response(json === 'null' ? '' : 'window.SITE_DATA=' + json + ';', {
    headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function POST(request) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || decodeURIComponent(request.headers.get('x-password') || '') !== password) {
    return Response.json({ error: 'password' }, { status: 401 });
  }
  try {
    const text = await request.text();
    const data = JSON.parse(text);
    if (data.check) {
      await list({ limit: 1 });
      return Response.json({ ok: true, canUpload: !!process.env.BLOB_READ_WRITE_TOKEN });
    }
    if (!Array.isArray(data.P)) return Response.json({ error: 'bad data' }, { status: 400 });
    await put('data/' + Date.now() + '.json', text, { access: 'public', contentType: 'application/json' });
    const old = (await all()).slice(0, -5);
    if (old.length) await del(old.map((b) => b.url));
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'storage' }, { status: 500 });
  }
}
