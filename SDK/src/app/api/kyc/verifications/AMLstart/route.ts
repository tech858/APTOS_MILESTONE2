import { NextResponse } from "next/server";
import { KYCAID, kycaidFetch } from "@/lib/kyc";

export async function POST(req: Request) {
  const { applicant_id } = await req.json();

  const r = await kycaidFetch("/verifications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      applicant_id,
      form_id: KYCAID.AML_FORM_ID, // pulls your configured checks (doc/facial/etc.)
    }),
  });

  if (!r.ok) return NextResponse.json({ error: await r.json() }, { status: r.status });
  // { verification_id, status }
  return NextResponse.json(await r.json());
}
