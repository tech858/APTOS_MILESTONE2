import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customerKycProofsAptos } from "@/lib/db/schema/kyc";
import { eq } from "drizzle-orm";
import { publishCommitment } from "@/lib/aptos/aptosClient";
import { SignatureVerifier } from "@/lib/aptos/signatureVerifier";
import { createHash } from "crypto";

// Helper: hex string to bytes array
const hexToBytes = (hex: string): number[] => {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 2) {
    bytes.push(parseInt(clean.substr(i, 2), 16));
  }
  return bytes;
};

// Generate commitment hash from proof (server-side version)
const generateCommitmentHashServer = (proof: {
  task: string;
  result: { verify_timestamp: number; data: string };
  validatorAddress: string;
}): string => {
  const input = `${proof.task}:${proof.result.verify_timestamp}:${proof.validatorAddress}:${proof.result.data}`;
  // Use Node.js crypto for server-side
  const hash = createHash('sha256').update(input).digest('hex');
  return '0x' + hash;
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { proof, userSignature, applicantId, userId, email } = body;

    console.log("Aptos commit request received:", {
      applicantId,
      userId,
      hasProof: !!proof,
      hasSignature: !!userSignature,
    });

    // Validate required fields
    if (!proof || !userSignature || !applicantId) {
      return NextResponse.json(
        { error: "Unable to process your request. Please try again." },
        { status: 400 }
      );
    }

    // Verify signature
    const verificationResult = await SignatureVerifier.verify(userSignature);
    if (!verificationResult.valid) {
      console.error("Signature verification failed:", verificationResult.error);
      return NextResponse.json(
        { error: "Signature verification failed. Please try signing again." },
        { status: 400 }
      );
    }

    console.log("Signature verified successfully, type:", verificationResult.type);

    // Generate commitment hash
    const commitmentHashHex = generateCommitmentHashServer(proof);
    const commitmentHashBytes = hexToBytes(commitmentHashHex);

    // Get userId from existing customerKycProofsAptos record
    const existingAptosProof = await db
      .select({ 
        userId: customerKycProofsAptos.userId,
        hash: customerKycProofsAptos.hash,
      })
      .from(customerKycProofsAptos)
      .where(eq(customerKycProofsAptos.applicantId, applicantId))
      .limit(1);

    if (!existingAptosProof[0]?.userId) {
      console.error("No userId found for applicant:", applicantId);
      return NextResponse.json(
        { error: "Unable to retrieve user information. Please try again." },
        { status: 400 }
      );
    }

    const validUserId = existingAptosProof[0].userId;

    // Check if commitment already exists on-chain
    const { verifyCommitment } = await import('@/lib/aptos/aptosClient');
    const commitmentExists = await verifyCommitment(commitmentHashBytes);
    
    let transactionHash: string;
    
    // Check if record already exists in customerKycProofsAptos (before blockchain check)
    const existingAptosRecord = await db
      .select({ 
        transactionHash: customerKycProofsAptos.transactionHash,
        committedAt: customerKycProofsAptos.committedAt,
      })
      .from(customerKycProofsAptos)
      .where(eq(customerKycProofsAptos.commitmentHash, commitmentHashHex))
      .limit(1);

    if (commitmentExists || existingAptosRecord[0]?.transactionHash) {
      console.log("Commitment already exists on-chain, skipping publish");
      // Use existing transaction hash if available
      transactionHash = existingAptosRecord[0]?.transactionHash || 'existing';
    } else {
      // Publish commitment to Aptos blockchain
      // Using default values for issuerId and validityWindow (can be made configurable)
      const issuerId = 1; // Default issuer ID
      const validityWindow = 365 * 24 * 60 * 60; // 1 year in seconds

      console.log("Publishing commitment to Aptos...");
      try {
        transactionHash = await publishCommitment(
          commitmentHashBytes,
          issuerId,
          validityWindow
        );
        console.log("Commitment published successfully, transaction hash:", transactionHash);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error("Failed to publish commitment to Aptos:", errorMessage);
        
        // Check if error is "commitment already exists"
        if (errorMessage.includes('ECOMMITMENT_EXISTS') || errorMessage.includes('already exists')) {
          console.log("Commitment exists on-chain, continuing with database update");
          transactionHash = 'existing';
        } else {
          return NextResponse.json(
            { error: "Unable to complete the blockchain transaction. Please try again later." },
            { status: 500 }
          );
        }
      }
    }

    // Check if record already exists in customerKycProofsAptos
    const existing = await db
      .select()
      .from(customerKycProofsAptos)
      .where(eq(customerKycProofsAptos.applicantId, applicantId))
      .limit(1);

    // Extract zkData from proof (similar to webhook route)
    const baseData = proof.data?.data || {};
    const zkData = {
      isBigger18: baseData.isBigger18 !== undefined ? baseData.isBigger18 : undefined,
      isMale: baseData.isMale !== undefined ? baseData.isMale : undefined,
      isKycStatus: true, // Commitment means verification is complete
      country: baseData.country || "",
      expiracyDate: baseData.expiry_date || baseData.expiracyDate || "",
    };

    const expiresAt = baseData.expiry_date ? new Date(baseData.expiry_date) : null;

    if (existing[0]) {
      // Update existing record
      await db
        .update(customerKycProofsAptos)
        .set({
          commitmentHash: commitmentHashHex,
          transactionHash: transactionHash !== 'existing' ? transactionHash : (existing[0].transactionHash || null),
          walletAddress: userSignature.wallet_address,
          userSignature: userSignature, // Store the complete signature object
          committedAt: existing[0].committedAt || (transactionHash !== 'existing' ? new Date() : null),
          zkData: zkData,
          expiresAt: expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(customerKycProofsAptos.applicantId, applicantId));

      console.log("Updated existing Aptos commitment for applicant:", applicantId);
    } else {
      // Create new record
      await db.insert(customerKycProofsAptos).values({
        userId: validUserId, // Use userId from database
        applicantId: applicantId,
        email: email || null,
        commitmentHash: commitmentHashHex,
        transactionHash: transactionHash !== 'existing' ? transactionHash : null,
        walletAddress: userSignature.wallet_address,
        userSignature: userSignature, // Store the complete signature object
        committedAt: transactionHash !== 'existing' ? new Date() : null,
        zkData: zkData,
        expiresAt: expiresAt,
        hash: existingAptosProof[0]?.hash || null, // Copy hash if available
      });

      console.log("Created new Aptos commitment for applicant:", applicantId);
    }

    return NextResponse.json({
      success: true,
      commitmentHash: commitmentHashHex,
      transactionHash: transactionHash,
      walletAddress: userSignature.wallet_address,
    });
  } catch (error) {
    console.error("Aptos commit error:", error);
    // Don't expose technical errors to users
    return NextResponse.json(
      { error: "An error occurred while processing your request. Please try again." },
      { status: 500 }
    );
  }
}

