import { NextResponse } from 'next/server';

/**
 * Newsletter sign-up endpoint.
 *
 * Squarespace's own form handler cannot be called from outside Squarespace, so
 * this route forwards the address to whatever provider you configure:
 *
 *   NEWSLETTER_ENDPOINT=https://…   (a Mailchimp/Buttondown/Resend/Formspree URL)
 *   NEWSLETTER_API_KEY=…            (optional; sent as a Bearer token)
 *
 * Set those in Vercel → Project → Settings → Environment Variables. Never commit
 * them. Without NEWSLETTER_ENDPOINT the route replies 501 so the UI can say so
 * honestly instead of silently dropping sign-ups.
 */
export async function POST(request: Request) {
  let email: unknown;
  try {
    ({ email } = (await request.json()) as { email?: unknown });
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 });
  }

  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }

  const endpoint = process.env.NEWSLETTER_ENDPOINT;
  if (!endpoint) {
    return NextResponse.json(
      { message: 'Newsletter sign-up is not connected yet. Please email friquefotography@gmail.com.' },
      { status: 501 },
    );
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.NEWSLETTER_API_KEY
          ? { Authorization: `Bearer ${process.env.NEWSLETTER_API_KEY}` }
          : {}),
      },
      body: JSON.stringify({ email }),
    });

    if (!upstream.ok) {
      return NextResponse.json({ message: 'Sign-up failed. Please try again later.' }, { status: 502 });
    }
    return NextResponse.json({ message: 'Thank you for signing up.' });
  } catch {
    return NextResponse.json({ message: 'Sign-up failed. Please try again later.' }, { status: 502 });
  }
}
