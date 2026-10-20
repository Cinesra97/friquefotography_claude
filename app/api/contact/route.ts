import { NextResponse } from 'next/server';

import { site } from '@/data/site';

/**
 * Contact form endpoint.
 *
 * The Squarespace form handler is not usable off-platform, so this forwards the
 * submission to whatever provider you configure:
 *
 *   CONTACT_ENDPOINT=https://…   (Formspree, Resend, a Zapier hook, …)
 *   CONTACT_API_KEY=…            (optional; sent as a Bearer token)
 *
 * Set these in Vercel → Project → Settings → Environment Variables. Never commit
 * them. Without CONTACT_ENDPOINT the route replies 501 and the form tells the
 * visitor to email directly rather than silently discarding the message.
 */
export async function POST(request: Request) {
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 });
  }

  const required = ['firstName', 'lastName', 'email', 'message'] as const;
  for (const key of required) {
    if (typeof payload[key] !== 'string' || (payload[key] as string).trim() === '') {
      return NextResponse.json({ message: 'Please fill in all required fields.' }, { status: 400 });
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email as string)) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }

  const endpoint = process.env.CONTACT_ENDPOINT;
  if (!endpoint) {
    return NextResponse.json(
      { message: `Messages are not connected yet. Please email ${site.email} directly.` },
      { status: 501 },
    );
  }

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.CONTACT_API_KEY ? { Authorization: `Bearer ${process.env.CONTACT_API_KEY}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    if (!upstream.ok) {
      return NextResponse.json({ message: 'Message could not be sent. Please try again later.' }, { status: 502 });
    }
    return NextResponse.json({ message: 'Thank you — your message has been sent.' });
  } catch {
    return NextResponse.json({ message: 'Message could not be sent. Please try again later.' }, { status: 502 });
  }
}
