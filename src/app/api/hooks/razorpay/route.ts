import { webhook } from '@/lib/billing'

export async function POST(req: Request) {
  const signature = req.headers.get('x-razorpay-signature')
  if (!signature) return new Response(null, { status: 401 })
  if (Number(req.headers.get('content-length')) > 131072) return new Response(null, { status: 413 })
  try {
    const bytes = Buffer.from(await req.arrayBuffer())
    if (bytes.length > 131072) return new Response(null, { status: 413 })
    return new Response(null, { status: (await webhook(bytes, signature)) ? 204 : 401 })
  } catch {
    return new Response(null, { status: 503 })
  }
}
