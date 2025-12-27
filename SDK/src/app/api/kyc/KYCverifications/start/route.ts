import { NextResponse } from "next/server";
import { KYCAID, kycaidFetch } from "@/lib/kyc";
import { db } from "@/lib/db";
import { customerKycProofsAptos } from "@/lib/db/schema/kyc";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  try {
    const { applicant_id, platformUserId, email, tokenId } = await req.json();

    if (!applicant_id) {
      return NextResponse.json(
        { error: "applicant_id is required" },
        { status: 400 }
      );
    }

    // Start verification with KYCAID
    const r = await kycaidFetch("/verifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicant_id,
        form_id: KYCAID.FORM_ID,
      }),
    });

    if (!r.ok) {
      return NextResponse.json({ error: await r.json() }, { status: r.status });
    }

    const verificationResult = await r.json();

    // Create pending Aptos commitment record if platformUserId and email are provided
    if (platformUserId && email) {
      try {
        // Check if record already exists for this applicant
        const existing = await db
          .select()
          .from(customerKycProofsAptos)
          .where(eq(customerKycProofsAptos.applicantId, applicant_id))
          .limit(1);

        if (!existing[0]) {
          // Create pending record - don't include age/gender until verified
          await db.insert(customerKycProofsAptos).values({
            userId: platformUserId, // Platform user ID (API key owner)
            applicantId: applicant_id,
            email: email,
            tokenId: tokenId || null, // Store token ID for proof retrieval
            zkData: {
              isKycStatus: false, // Pending - will be true when webhook fires
              country: "",
              expiracyDate: "",
              // isBigger18 and isMale are not set until verification completes
            },
            expiresAt: null, // Will be set when webhook fires
            // commitmentHash, transactionHash, walletAddress, committedAt remain null until user commits
          });
        } else if (tokenId && !existing[0].tokenId) {
          // Update existing record with tokenId if not already set
          await db
            .update(customerKycProofsAptos)
            .set({ tokenId: tokenId })
            .where(eq(customerKycProofsAptos.applicantId, applicant_id));
        }
      } catch (dbError) {
        console.error("Error creating pending Aptos commitment record:", dbError);
        // Don't fail the request if DB insert fails
      }
    }

    // { verification_id, status }
    return NextResponse.json(verificationResult);
  } catch (error) {
    console.error("Error starting verification:", error);
    return NextResponse.json(
      { error: "Failed to start verification" },
      { status: 500 }
    );
  }
}
