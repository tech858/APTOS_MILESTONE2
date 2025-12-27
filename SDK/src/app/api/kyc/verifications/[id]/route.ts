/*import { NextResponse } from "next/server";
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
*/

// src/app/api/kyc/verifications/[id]/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { apikey } from "@/lib/db/schema/auth";
import { eq } from "drizzle-orm";
import { kycaidFetch } from "@/lib/kyc";
import { DeleteEncryptedProofsKYCKey } from "@/lib/page-modules/modules";

export const runtime = "nodejs";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-user-id, x-api-key",
  "Access-Control-Max-Age": "86400",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

async function verifyApiKey(userID: string, key: string) {
  // Verify the API key using Better Auth
  const verificationResult = await auth.api.verifyApiKey({
    body: {
      key: key,
    },
    headers: new Headers(),
  });

  if (!verificationResult.valid || !verificationResult.key) {
    return { isValid: false };
  }

  // Get the key details to check userId and prefix
  const keyRecord = await db
    .select({
      userId: apikey.userId,
      prefix: apikey.prefix,
    })
    .from(apikey)
    .where(eq(apikey.key, key))
    .limit(1);

  if (!keyRecord[0] || keyRecord[0].userId !== userID) {
    return { isValid: false };
  }

  const type = keyRecord[0].prefix === "prod_" ? ("prod_key" as const) : ("test_key" as const);
  return { isValid: true, type };
}

// Only one arg -> always valid for App Router route handlers
export async function GET(req: Request) {
  const headers = new Headers(corsHeaders);

  try {
    // e.g. /api/kyc/verifications/XYZ → take last path segment as id
    const url = new URL(req.url);
    const segments = url.pathname.split("/").filter(Boolean);
    const id = segments[segments.length - 1];
    if (!id) {
      return NextResponse.json({ error: "Missing verification id" }, { status: 400, headers });
    }

    const userID = req.headers.get("x-user-id") ?? "";
    const apiKey = req.headers.get("x-api-key") ?? "";
    if (!userID || !apiKey) {
      return NextResponse.json({ error: "Missing x-user-id or x-api-key header" }, { status: 400, headers });
    }

    const verification = await verifyApiKey(userID, apiKey);
    if (!verification.isValid) {
      return NextResponse.json({ success: false, error: "Invalid key or user mismatch" }, { status: 401, headers });
    }

    if (verification.type !== "prod_key") {
      return NextResponse.json(
        { success: false, error: "Test keys cannot access KYCAID verifications endpoint", type: verification.type, trial: "trial" in verification ? verification.trial : null },
        { status: 403, headers }
      );
    }

    const r = await kycaidFetch(`/verifications/${id}`);

    if (!r.ok) {
      const errBody = await r.json().catch(() => ({}));
      return NextResponse.json({ error: errBody }, { status: r.status, headers });
    }
  
    const data = await r.json();
if (data.status !== "completed" && data.status !== "pending") {
  await DeleteEncryptedProofsKYCKey(id);
  console.log("❌ Declined proof");

  return NextResponse.json(
    { message: "declined proof" },
    { status: 200 }
  );
}

    const d = await kycaidFetch(`/applicants/${data.applicant_id}`);

    const applicant=await d.json();
    //console.log("data applicant",appicant.first_name)
    //console.log("data applicant",appicant.last_name)
      //console.log("data applicant",appicant.documents[0].expiry_date)

   const expiryDateStr = applicant.documents?.[0]?.expiry_date;

  if (expiryDateStr) {
    const expiryDate = new Date(expiryDateStr);
    const today = new Date();

    if (today > expiryDate) {
      // Delete the proof
      await DeleteEncryptedProofsKYCKey(id);

      console.log("❌ Proof expired");

      return NextResponse.json(
        { message: "proof expired", success: false },
        { status: 200 }
      );
    }}
return NextResponse.json(
  {
    success: true,
    data: {
      first_name: applicant.first_name,
      last_name: applicant.last_name,
      expiry_date: applicant.documents?.[0]?.expiry_date,
      status: data.status,
    },
  },
  { status: 200, headers }
);
  } catch (e) {
    console.error("Merged verification error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500, headers });
  }
}
