import { kycaidFetch } from "@/lib/kyc";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const applicantId = searchParams.get("applicant_id");

  if (!applicantId) {
    return NextResponse.json(
      { error: "applicant_id query parameter is required" },
      { status: 400 }
    );
  }

  // Call Kycaid API to get applicant data
  const r = await kycaidFetch(`/applicants/${applicantId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!r.ok) {
    return NextResponse.json({ error: await r.json() }, { status: r.status });
  }

  const data = await r.json();
  
   
    
  const response = {
    applicantId,
    external_id:data.external_applicant_id,
    email:data.email
    
  };

  return NextResponse.json(response);
}
