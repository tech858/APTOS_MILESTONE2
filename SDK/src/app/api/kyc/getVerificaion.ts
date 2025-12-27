// lib/kyc/getVerification.ts

import { kycaidFetch } from "@/lib/kyc";

export async function getVerification(id: string) {
  const response = await kycaidFetch(`/verifications/${id}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(`Failed to fetch verification: ${JSON.stringify(data)}`);
  }

  return data; // { status: "pending" | "completed" | "verified", ... }
}
