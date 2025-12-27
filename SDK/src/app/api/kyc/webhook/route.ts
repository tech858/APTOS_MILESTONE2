import { kycaidFetch } from "@/lib/kyc";
// sendKycResultEmail and sendKycFailureEmail are commented out - using token-based proof retrieval instead
// import { sendKycResultEmail, sendKycFailureEmail } from "@/lib/page-modules/modules";
import { callZkPass, hashKycPayload, calculateAge, encryptProofWithToken } from "@/lib/page-modules/modules";
import { db } from "@/lib/db";
import { customerKycProofsAptos } from "@/lib/db/schema/kyc";
import { sdkToken } from "@/lib/db/schema/auth";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, applicant_id } = body;

    console.log("Webhook received:", { applicant_id, type });

    if (type != "VERIFICATION_COMPLETED") {
      return NextResponse.json(
        { error: "Webhook processing failed" },
        { status: 400 }
      );
    }

    const r = await kycaidFetch(`/applicants/${applicant_id}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!r.ok) {
      return NextResponse.json({ error: await r.json() }, { status: r.status });
    }

    const data = await r.json();

    console.log("Applicant data:", {
      external_id: data.external_applicant_id,
      email: data.email,
      verification_status: data.verification_status
    });

    // Check if verification failed
    const verificationStatus = data.verification_status;
    const isVerificationFailed = verificationStatus && 
      verificationStatus !== "valid" && 
      verificationStatus !== "pending";

    // If verification failed, mark as failed in database and send failure email
    if (isVerificationFailed) {
      const existing = await db
        .select()
        .from(customerKycProofsAptos)
        .where(eq(customerKycProofsAptos.applicantId, applicant_id))
        .limit(1);

      if (existing[0]) {
        await db
          .update(customerKycProofsAptos)
          .set({
            zkData: {
              isKycStatus: false, // Failed verification
              country: "",
              expiracyDate: "",
              // isBigger18 and isMale are not set for failed verifications
            },
            updatedAt: new Date(),
          })
          .where(eq(customerKycProofsAptos.applicantId, applicant_id));
        
        console.log("Marked Aptos commitment record as failed for applicant:", applicant_id);
      }
      
      // Email sending commented out - using token-based proof retrieval instead
      // try {
      //   await sendKycFailureEmail(
      //     data.email,
      //     "KYC Verification Failed",
      //     verificationStatus
      //   );
      // } catch (err) {
      //   console.error("Failure email failed:", err);
      // }
      
      // Return early - don't process ZkPass for failed verifications
      return NextResponse.json({ 
        received: true, 
        status: "failed",
        verification_status: verificationStatus 
      });
    }

    const result = await callZkPass(applicant_id);
    console.log(result)
    // Email sending commented out - using token-based proof retrieval instead
    // try {
      //   await sendKycResultEmail(
        //     data.email,
        //     "Your KYC Verification Result",
        //     result
        //   );
        // } catch (err) {
          //   console.error("Email failed:", err);
          // }
          
    const hash = await hashKycPayload(result);
    console.log('🔐 Webhook - Hashing proof payload:');
    console.log('  - Result object:', JSON.stringify(result, null, 2));
    console.log('  - Generated hash:', hash);
    const baseData = result.data.data;
    const responses = result.data.result.asserts.response;

    // Normalize tips
    const tipsArray = responses.flatMap(r => {
      if (!r.tips) return [];
      return Array.isArray(r.tips) ? r.tips : [r.tips];
    });

    const combinedJson = {
      ...baseData,
      tips: {
        length: tipsArray.length,
        values: tipsArray
      }
    };

    console.log("Combined JSON:", combinedJson);
    console.log("Hash:", hash);
    
    // Calculate age from DOB if available
    const age = calculateAge(data.dob);
    const isBigger18 = age !== null && age >= 18;
    
    // Extract zkData fields
    const zkData = {
      isBigger18: isBigger18,
      isMale: baseData.isMale || false,
      isKycStatus: true, // Verification completed successfully
      country: baseData.country || "",
      expiracyDate: baseData.expiry_date || "",
    };

    // Check if record already exists (created when verification started)
    const existing = await db
      .select({
        id: customerKycProofsAptos.id,
        tokenId: customerKycProofsAptos.tokenId,
        userId: customerKycProofsAptos.userId,
      })
      .from(customerKycProofsAptos)
      .where(eq(customerKycProofsAptos.applicantId, applicant_id))
      .limit(1);
    
    console.log("RYAD HERE")
    console.log(existing)

    let encryptedProof: string | null = null;

    // Encrypt proof with token if tokenId exists
    if (existing[0]?.tokenId) {
      try {
        // Get token from sdkToken table
        const tokenRecord = await db
          .select({ token: sdkToken.token })
          .from(sdkToken)
          .where(eq(sdkToken.id, existing[0].tokenId))
          .limit(1);

        if (tokenRecord[0]?.token) {
          // Encrypt proof with token-derived key
          encryptedProof = encryptProofWithToken(result, tokenRecord[0].token);
          console.log("Encrypted proof stored for applicant:", applicant_id);
        } else {
          console.warn("Token not found for tokenId:", existing[0].tokenId);
        }
      } catch (encryptError) {
        console.error("Error encrypting proof:", encryptError);
      }
    }

    if (existing[0]) {
      // Update existing record with zk proof data (but still pending commitment)
      await db
        .update(customerKycProofsAptos)
        .set({
          zkData: zkData,
          hash: hash, // Store the hash of the KYC proof
          tempHash: encryptedProof, // Store encrypted proof for token-based retrieval
          expiresAt: baseData.expiry_date ? new Date(baseData.expiry_date) : null,
          updatedAt: new Date(),
          // commitmentHash, transactionHash, walletAddress, committedAt remain null until user commits
        })
        .where(eq(customerKycProofsAptos.applicantId, applicant_id));
      
      console.log("Updated existing Aptos commitment record for applicant:", applicant_id);
    } else {
      // Create new record if it doesn't exist (fallback)
      await db.insert(customerKycProofsAptos).values({
        userId: data.external_applicant_id, // Platform user ID (API key owner)
        applicantId: applicant_id,
        email: data.email,
        zkData: zkData,
        hash: hash, // Store the hash of the KYC proof
        tempHash: encryptedProof, // Store encrypted proof for token-based retrieval
        expiresAt: baseData.expiry_date ? new Date(baseData.expiry_date) : null,
        // commitmentHash, transactionHash, walletAddress, committedAt remain null until user commits
      });
      
      console.log("Created new Aptos commitment record for applicant:", applicant_id);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 400 }
    );
  }
}
