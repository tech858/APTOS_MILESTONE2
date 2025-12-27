// app/api/updatebalance/route.ts
import { db } from '@/lib/db';
import { wallets, transactions } from '@/lib/db/schema/finance';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, amount } = body;

    console.log("Received body:", body);

    if (!userId || typeof amount !== 'number') {
      return NextResponse.json({ success: false, message: 'Invalid input' }, { status: 400 });
    }

    // Fetch current wallet balance
    const walletResult = await db
      .select({
        id: wallets.id,
        balance: wallets.balance,
      })
      .from(wallets)
      .where(eq(wallets.userId, userId))
      .limit(1);

    if (!walletResult[0]) {
      return NextResponse.json({ success: false, message: 'Wallet not found' }, { status: 404 });
    }

    const currentBalance = parseFloat(walletResult[0].balance || '0');
    const newBalance = currentBalance - amount;

    if (newBalance < 0) {
      return NextResponse.json({ success: false, message: 'Insufficient balance' }, { status: 400 });
    }

    // Update wallet balance
    await db
      .update(wallets)
      .set({
        balance: newBalance.toString(),
        updatedAt: new Date(),
        lastTransactionAt: new Date(),
      })
      .where(eq(wallets.id, walletResult[0].id));

    // Create a transaction record
    await db.insert(transactions).values({
      userId: userId,
      walletId: walletResult[0].id,
      type: 'payment',
      amount: amount.toString(),
      status: 'completed',
      currency: 'USD',
      completedAt: new Date(),
    });

    // Return new balance
    return NextResponse.json({ success: true, balance: newBalance });

  } catch (err: unknown) {
    console.error("Unhandled error in update-balance:", err);
    const errorMessage = err instanceof Error ? err.message : 'Unexpected error occurred';
    return NextResponse.json({ success: false, message: errorMessage }, { status: 500 });
  }
}
