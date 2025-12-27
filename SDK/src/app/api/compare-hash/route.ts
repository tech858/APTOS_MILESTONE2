import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customerKycProofsAptos } from "@/lib/db/schema/kyc";

export async function POST(req: NextRequest) {
  try {
    const { hash } = await req.json();

    if (!hash) {
      return NextResponse.json(
        { error: "Hash is required" },
        { status: 400 }
      );
    }

    // Query ALL proof records in the database (no user filter)
    const proofRecords = await db
      .select({
        id: customerKycProofsAptos.id,
        applicantId: customerKycProofsAptos.applicantId,
        email: customerKycProofsAptos.email,
        hash: customerKycProofsAptos.hash,
        commitmentHash: customerKycProofsAptos.commitmentHash,
        transactionHash: customerKycProofsAptos.transactionHash,
        walletAddress: customerKycProofsAptos.walletAddress,
        committedAt: customerKycProofsAptos.committedAt,
        zkData: customerKycProofsAptos.zkData,
        createdAt: customerKycProofsAptos.createdAt,
      })
      .from(customerKycProofsAptos);

    // Check all records for matching hash (case-sensitive exact match)
    const matchingProof = proofRecords.find((record) => record.hash === hash);

    if (matchingProof) {
      // Hash match found - return success with proof metadata
      return NextResponse.json({
        match: true,
        proofData: {
          applicantId: matchingProof.applicantId,
          email: matchingProof.email,
          commitmentHash: matchingProof.commitmentHash,
          transactionHash: matchingProof.transactionHash,
          walletAddress: matchingProof.walletAddress,
          committedAt: matchingProof.committedAt,
          zkData: matchingProof.zkData,
          createdAt: matchingProof.createdAt,
        },
      });
    }

    // No matching hash found
    return NextResponse.json({ match: false });
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error("Error comparing hash:", err.message);
      return NextResponse.json(
        { error: err.message },
        { status: 500 }
      );
    } else {
      console.error("An unknown error occurred");
      return NextResponse.json(
        { error: "An unknown error occurred" },
        { status: 500 }
      );
    }
  }
}
