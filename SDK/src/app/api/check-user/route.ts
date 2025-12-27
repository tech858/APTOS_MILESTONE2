import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema/auth";
import { eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ exists: false, error: "Missing userId" }, { status: 400 });
    }

    const userRecord = await db
      .select({
        id: user.id,
      })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    return NextResponse.json({ exists: !!userRecord[0] });
  } catch (err: unknown) {
    if (err instanceof Error) {
      return NextResponse.json({ exists: false, error: err.message }, { status: 500 });
    }
    return NextResponse.json({ exists: false, error: String(err) }, { status: 500 });
  }
}
