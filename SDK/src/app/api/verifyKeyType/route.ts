import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/lib/db';
import { apikey } from '@/lib/db/schema/auth';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { key } = body;

    if (!key) {
      return NextResponse.json(
        { error: 'Missing key parameter' },
        { status: 400 }
      );
    }

    // Verify the API key using Better Auth
    const verificationResult = await auth.api.verifyApiKey({
      body: {
        key: key,
      },
      headers: req.headers,
    });

    if (!verificationResult.valid || !verificationResult.key) {
      return NextResponse.json({ 
        success: false,
        error: 'Invalid API key' 
      });
    }

    // Get the key prefix to determine type
    const keyRecord = await db
      .select({
        prefix: apikey.prefix,
      })
      .from(apikey)
      .where(eq(apikey.key, key))
      .limit(1);

    if (!keyRecord[0]) {
      return NextResponse.json({ 
        success: false,
        error: 'Key not found' 
      });
    }

    const prefix = keyRecord[0].prefix;
    const type = prefix === 'prod_' ? 'prod_key' : 'test_key';

    return NextResponse.json({
      success: true,
      type: type,
    });

  } catch (error) {
    console.error('Error verifying key type:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
