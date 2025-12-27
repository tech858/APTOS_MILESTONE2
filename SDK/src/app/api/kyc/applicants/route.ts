import { kycaidFetch } from "@/lib/kyc";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();
  // Minimal required for PERSON; add more fields as needed
  const payload = {
    type: "PERSON",
    first_name: body.first_name,
    last_name: body.last_name,
    dob: body.dob,                      // YYYY-MM-DD
    email: body.email,
    external_applicant_id: body.userId, // helps dedupe across retries
    Gender:body.gender
  };

  const r = await kycaidFetch("/applicants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    return NextResponse.json({ error: await r.json() }, { status: r.status });
  }
  // { applicant_id: "..." }
  return NextResponse.json(await r.json());
}
