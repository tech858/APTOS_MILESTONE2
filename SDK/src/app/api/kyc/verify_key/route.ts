import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';

export async function POST(req: NextRequest) {
  try {
    const { key } = await req.json();
    if (!key) {
      return NextResponse.json({ error: 'Missing key' }, { status: 400 });
    }

    // Verify the API key using Better Auth
    const verificationResult = await auth.api.verifyApiKey({
      body: {
        key: key,
      },
      headers: req.headers,
    });

    if (!verificationResult.valid || !verificationResult.key) {
      return NextResponse.json({ exists: false });
    }

    return NextResponse.json({ exists: true });
  } catch (err) {
    console.error('API key verification error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
} 