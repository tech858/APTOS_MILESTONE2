///Users/mac/Desktop/z_KYC-sdk/kyc/src/app/api/kyc/KYCverifications /[id]/route.ts
import { NextResponse } from "next/server";
import { kycaidFetch } from "@/lib/kyc";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> } // 👈 params is a Promise
) {
  const { id } = await context.params; // 👈 await it here
  const r = await kycaidFetch(`/verifications/${id}`);

  if (!r.ok) {
    return NextResponse.json({ error: await r.json() }, { status: r.status });
  }

  return NextResponse.json(await r.json()); // includes status like pending/completed/verified
}

