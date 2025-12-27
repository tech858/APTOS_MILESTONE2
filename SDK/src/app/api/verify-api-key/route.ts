import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/server';
import { db } from '@/lib/db';
import { apikey, user, sdkToken } from '@/lib/db/schema/auth';
import { eq, and, gt, sql } from 'drizzle-orm';

export async function POST(req: NextRequest) {
  try {
    const { apikey: apiKeyOrToken } = await req.json();

    if (!apiKeyOrToken) {
      return NextResponse.json(
        { valid: false, error: 'API key or token is required' },
        { status: 400 }
      );
    }

    // Check if it's a token (64 hex characters) or API key (has prefix)
    const isToken = /^[a-f0-9]{64}$/i.test(apiKeyOrToken);
    
    let keyRecord;
    let userId;
    let tokenRecord: Array<{ id: string; apiKeyId: string; userId: string; expiresAt: Date; used: boolean | null }> | undefined;

    if (isToken) {
      // Handle token validation
      // Use SQL NOW() to match database timezone
      // Allow token reuse for proof retrieval - only check expiration, not used flag
      tokenRecord = await db
        .select({
          id: sdkToken.id,
          apiKeyId: sdkToken.apiKeyId,
          userId: sdkToken.userId,
          expiresAt: sdkToken.expiresAt,
          used: sdkToken.used,
        })
        .from(sdkToken)
        .where(
          and(
            eq(sdkToken.token, apiKeyOrToken),
            gt(sdkToken.expiresAt, sql`NOW()`) // Use database's NOW() instead of JavaScript Date
            // Removed used check to allow token reuse for proof retrieval
          )
        )
        .limit(1);

      if (!tokenRecord[0]) {
        return NextResponse.json(
          { valid: false, error: 'Invalid or expired token' },
          { status: 401 }
        );
      }

      // Don't mark token as used - allow reuse for proof retrieval
      // Token will remain valid until expiration (1 week)

      // Get the API key record to get prefix and other info
      keyRecord = await db
        .select({
          id: apikey.id,
          userId: apikey.userId,
          prefix: apikey.prefix,
          enabled: apikey.enabled,
          expiresAt: apikey.expiresAt,
        })
        .from(apikey)
        .where(eq(apikey.id, tokenRecord[0].apiKeyId))
        .limit(1);

      userId = tokenRecord[0].userId;
    } else {
      // Handle API key validation (backward compatibility)
      const verificationResult = await auth.api.verifyApiKey({
        body: {
          key: apiKeyOrToken,
        },
        headers: req.headers,
      });

      if (!verificationResult.valid || !verificationResult.key) {
        return NextResponse.json(
          { 
            valid: false, 
            error: verificationResult.error?.message || 'Invalid or expired API key' 
          },
          { status: 401 }
        );
      }

      const keyId = verificationResult.key.id;

      keyRecord = await db
        .select({
          id: apikey.id,
          userId: apikey.userId,
          prefix: apikey.prefix,
          enabled: apikey.enabled,
          expiresAt: apikey.expiresAt,
        })
        .from(apikey)
        .where(eq(apikey.id, keyId))
        .limit(1);

      userId = keyRecord[0]?.userId;
    }

    if (!keyRecord || !keyRecord[0]) {
      return NextResponse.json(
        { valid: false, error: 'API key record not found' },
        { status: 404 }
      );
    }

    if (!keyRecord[0].enabled) {
      return NextResponse.json(
        { valid: false, error: 'API key is disabled' },
        { status: 401 }
      );
    }

    // Check if key is expired
    if (keyRecord[0].expiresAt && new Date(keyRecord[0].expiresAt) < new Date()) {
      return NextResponse.json(
        { valid: false, error: 'API key has expired' },
        { status: 401 }
      );
    }

    // Get user information
    const userRecord = await db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
      })
      .from(user)
      .where(eq(user.id, userId || keyRecord[0].userId))
      .limit(1);

    if (!userRecord[0]) {
      return NextResponse.json(
        { valid: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Return key owner information
    return NextResponse.json({
      valid: true,
      keyOwner: {
        userId: userId || keyRecord[0].userId,
        email: userRecord[0].email,
        name: userRecord[0].name,
        prefix: keyRecord[0].prefix, // "test_" or "prod_"
        environment: keyRecord[0].prefix === 'prod_' ? 'prod' : 'test',
      },
      // Include tokenId if it's a token request
      ...(isToken && tokenRecord && tokenRecord[0] ? { tokenId: tokenRecord[0].id, token: apiKeyOrToken } : {}),
    });
  } catch (error) {
    console.error('API key/token verification error:', error);
    return NextResponse.json(
      { valid: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

