import { kycaidFetch } from "@/lib/kyc";
import { calculateAge } from "@/lib/page-modules/modules";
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
    dob: calculateAge(data.dob),
     isMale: data.gender === "M",
    email: data.email,
    verification_status: data.verification_status,
    expiry_date: data.documents?.[0]?.expiry_date, // Get the expiry date of the first document
    country: data.residence_country,
  };

  return NextResponse.json(response);
}
