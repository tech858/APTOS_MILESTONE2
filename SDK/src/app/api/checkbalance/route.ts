// app/api/checkbalance/route.ts

import { db } from '@/lib/db';
import { wallets } from '@/lib/db/schema/finance';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId } = body;

    console.log("Received body:", body);

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Invalid input: userId required' },
        { status: 400 }
      );
    }

    // Fetch the user's wallet balance
    const walletResult = await db
      .select({
        balance: wallets.balance,
      })
      .from(wallets)
      .where(eq(wallets.userId, userId))
      .limit(1);

    if (!walletResult[0]) {
      return NextResponse.json(
        { success: false, message: 'Wallet not found for user' },
        { status: 404 }
      );
    }

    const balance = parseFloat(walletResult[0].balance || '0');
    const isPositive = balance > 0;

    return NextResponse.json({
      success: true,
      userId,
      balance,
      isPositive,
    });

  } catch (err: unknown) {
    console.error("Unhandled error in check-balance:", err);

    const errorMessage =
      err instanceof Error ? err.message : 'Unexpected error occurred';

    return NextResponse.json(
      { success: false, message: errorMessage },
      { status: 500 }
    );
  }
}
