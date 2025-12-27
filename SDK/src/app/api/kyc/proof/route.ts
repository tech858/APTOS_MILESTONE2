import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customerKycProofsAptos } from "@/lib/db/schema/kyc";
import { sdkToken } from "@/lib/db/schema/auth";
import { eq, and, gt, sql } from "drizzle-orm";
import { decryptProofWithToken } from "@/lib/page-modules/modules";

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();

    if (!token) {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 }
      );
    }

    // Validate token format (64 hex characters)
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: "Invalid token format" },
        { status: 400 }
      );
    }

    // Verify token is valid and not expired
    const tokenRecord = await db
      .select({
        id: sdkToken.id,
        userId: sdkToken.userId,
        expiresAt: sdkToken.expiresAt,
      })
      .from(sdkToken)
      .where(
        and(
          eq(sdkToken.token, token),
          gt(sdkToken.expiresAt, sql`NOW()`)
        )
      )
      .limit(1);

    if (!tokenRecord[0]) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      );
    }

    // Find proof associated with this token
    const proofRecord = await db
      .select({
        id: customerKycProofsAptos.id,
        tempHash: customerKycProofsAptos.tempHash,
        zkData: customerKycProofsAptos.zkData,
        applicantId: customerKycProofsAptos.applicantId,
        email: customerKycProofsAptos.email,
        userId: customerKycProofsAptos.userId,
        updatedAt: customerKycProofsAptos.updatedAt,
        createdAt: customerKycProofsAptos.createdAt,
        commitmentHash: customerKycProofsAptos.commitmentHash, // Add this
        transactionHash: customerKycProofsAptos.transactionHash, // Add this
        walletAddress: customerKycProofsAptos.walletAddress, // Add this
        committedAt: customerKycProofsAptos.committedAt, // Add this
      })
      .from(customerKycProofsAptos)
      .where(eq(customerKycProofsAptos.tokenId, tokenRecord[0].id))
      .limit(1);

    if (!proofRecord[0]) {
      // No proof record found - user hasn't registered yet
      return NextResponse.json({
        registered: false,
        ready: false,
        message: "No registration found for this token.",
      });
    }

    // Record exists - user has registered
    // Check if verification failed (isKycStatus is false and no tempHash)
    const isKycStatus = proofRecord[0].zkData?.isKycStatus;
    const hasTempHash = !!proofRecord[0].tempHash;
    
    // Determine if verification failed:
    // - isKycStatus is false (not true)
    // - No tempHash (proof not generated)
    // - Record was updated significantly after creation (webhook processed it)
    // If updatedAt is more than 2 minutes after createdAt, webhook likely processed it
    const createdAt = proofRecord[0].createdAt ? new Date(proofRecord[0].createdAt).getTime() : 0;
    const updatedAt = proofRecord[0].updatedAt ? new Date(proofRecord[0].updatedAt).getTime() : 0;
    const timeDiff = updatedAt - createdAt;
    const wasProcessedByWebhook = timeDiff > 2 * 60 * 1000; // More than 2 minutes difference
    
    // Failed: isKycStatus is false, no tempHash, and webhook processed it
    const isFailed = isKycStatus === false && !hasTempHash && wasProcessedByWebhook;

    // Check if proof is ready (has tempHash)
    if (!hasTempHash) {
      // Proof record exists but not encrypted yet
      return NextResponse.json({
        registered: true,
        ready: false,
        failed: isFailed || false,
        message: isFailed 
          ? "Verification failed. You can register again." 
          : "Proof not ready yet. Please wait for verification to complete.",
        zkData: proofRecord[0].zkData,
        applicantId: proofRecord[0].applicantId,
        email: proofRecord[0].email || null,
      });
    }

    // Decrypt proof using token
    // At this point, tempHash is guaranteed to be non-null (checked above)
    if (!proofRecord[0].tempHash) {
      return NextResponse.json(
        { error: "Proof hash not found" },
        { status: 500 }
      );
    }
    
    try {
      const decryptedProof = decryptProofWithToken(
        proofRecord[0].tempHash,
        token
      );

      return NextResponse.json({
        registered: true,
        ready: true,
        proof: decryptedProof,
        zkData: proofRecord[0].zkData,
        applicantId: proofRecord[0].applicantId,
        email: proofRecord[0].email || null,
        commitmentHash: proofRecord[0].commitmentHash || null, // Add this
        transactionHash: proofRecord[0].transactionHash || null, // Add this
        walletAddress: proofRecord[0].walletAddress || null, // Add this
        committedAt: proofRecord[0].committedAt || null, // Add this
        isCommitted: !!(proofRecord[0].commitmentHash && proofRecord[0].transactionHash), // Add this
      });
    } catch (decryptError) {
      console.error("Error decrypting proof:", decryptError);
      return NextResponse.json(
        { error: "Failed to decrypt proof" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Proof retrieval error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

