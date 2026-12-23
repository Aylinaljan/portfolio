import { handleUpload } from '@vercel/blob/client';

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await handleUpload({
      body, request,
      onBeforeGenerateToken: async (pathname, password) => {
        if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) throw new Error('password');
        return { allowedContentTypes: ['image/*', 'video/*'], addRandomSuffix: true, maximumSizeInBytes: 500 * 1024 * 1024 };
      },
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
