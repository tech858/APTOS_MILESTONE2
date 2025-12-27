import { KycPayload, PricingField, PricingResponse, ZKPassVerification, ZkTask } from "@/types/three";
import { decryptJson, encryptJson, EncryptedData } from "../crypto";
import crypto from "crypto";
import { SESClient, SendRawEmailCommand } from "@aws-sdk/client-ses";

// Lazy initialization of SES client to avoid accessing server env vars on client
let ses: SESClient | null = null;

function getSESClient() {
  if (!ses) {
    // Only access env when actually needed (server-side only)
    // Use dynamic import to avoid bundling server code in client
    if (typeof window === 'undefined') {
      // Server-side only
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { env } = require("@/lib/config/env");
      ses = new SESClient({
        region: env.AWS_REGION || "us-west-1",
        credentials: {
          accessKeyId: env.AWS_ACCESS_KEY_ID || "",
          secretAccessKey: env.AWS_SECRET_ACCESS_KEY || "",
        },
      });
    } else {
      throw new Error("SES client can only be used server-side");
    }
  }
  return ses;
}


export async function compareHashWithUser(
  hash: string,
  user_id: string
): Promise<{ 
  match: boolean; 
  proofData?: {
    applicantId?: string | null;
    email?: string | null;
    commitmentHash?: string | null;
    transactionHash?: string | null;
    walletAddress?: string | null;
    committedAt?: string | null;
    zkData?: {
      isBigger18?: boolean;
      isMale?: boolean;
      isKycStatus: boolean;
      country: string;
      expiracyDate: string;
    } | null;
    createdAt?: string | null;
  };
}> {
  try {
    const res = await fetch("/api/compare-hash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hash, user_id }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || "Failed to compare hash");
    }

    return await res.json(); // { match: true/false, proofData?: {...} }
  }catch (err: unknown) {
  if (err instanceof Error) {
    console.error("Error comparing hash with user:", err.message);
  } else {
    console.error("An unknown error occurred");
  }
  throw err;
}

}


export async function sendKycResultEmail(
  to: string,
  subject: string,
  payload: KycPayload // KycPayload
) {
  // Convert the payload to formatted JSON
  const jsonContent = JSON.stringify(payload, null, 2); // raw JSON text

  const boundary = "NextPart";

  const rawEmail =
    `From: info.zkyc@gmail.com\r\n` +
    `To: ${to}\r\n` +
    `Subject: ${subject}\r\n` +
    `MIME-Version: 1.0\r\n` +
    `Content-Type: multipart/mixed; boundary="${boundary}"\r\n` +
    `\r\n` +

    // Email body
    `--${boundary}\r\n` +
    `Content-Type: text/plain; charset="UTF-8"\r\n` +
    `Content-Transfer-Encoding: 7bit\r\n` +
    `\r\n` +
    `Please find your KYC verification result attached as a JSON file.\r\n` +
    `\r\n` +

    // JSON attachment (raw text)
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset="UTF-8"; name="kyc-result.json"\r\n` +
    `Content-Disposition: attachment; filename="kyc-result.json"\r\n` +
    `Content-Transfer-Encoding: 7bit\r\n` +
    `\r\n` +
    `${jsonContent}\r\n` +
    `\r\n` +

    `--${boundary}--`;

  const command = new SendRawEmailCommand({
    RawMessage: {
      Data: Buffer.from(rawEmail, "utf-8"), // keep as UTF-8
    },
  });

  await getSESClient().send(command);
}

export async function sendKycFailureEmail(
  to: string,
  subject: string,
  verificationStatus: string
) {
  const failureMessage = `We regret to inform you that your KYC verification has failed.

Verification Status: ${verificationStatus}

Please review your submitted documents and try again. If you believe this is an error, please contact support.

Thank you for your understanding.`;

  const rawEmail =
    `From: info.zkyc@gmail.com\r\n` +
    `To: ${to}\r\n` +
    `Subject: ${subject}\r\n` +
    `MIME-Version: 1.0\r\n` +
    `Content-Type: text/plain; charset="UTF-8"\r\n` +
    `Content-Transfer-Encoding: 7bit\r\n` +
    `\r\n` +
    `${failureMessage}\r\n`;

  const command = new SendRawEmailCommand({
    RawMessage: {
      Data: Buffer.from(rawEmail, "utf-8"),
    },
  });

  await getSESClient().send(command);
}

interface OcrApiResponse {
  text: string;
}

export async function callOpenAIOCR(imageFile: File): Promise<Record<string, unknown>> {
  if (!imageFile) {
    throw new Error("No image file provided. Please upload a valid image.");
  }

  const formData = new FormData();
  formData.append('image', imageFile);

  let response: Response;
  try {
    response = await fetch('/api/ocr', {
      method: 'POST',
      body: formData,
    });
  } catch (networkError) {
    console.error("Network error while calling OCR API:", networkError);
    throw new Error("Cannot reach OCR service. Please check your internet connection or try again later.");
  }

  if (!response.ok) {
    if (response.status === 400) {
      throw new Error("No image uploaded. Please select an image file to extract text.");
    } else if (response.status === 500) {
      throw new Error("OCR service encountered an internal error. Please try again later.");
    } else {
      throw new Error(`OCR request failed with status ${response.status}.`);
    }
  }

  let result: OcrApiResponse;
  try {
    result = await response.json() as OcrApiResponse;
  } catch (jsonError) {
    console.error("Failed to parse OCR API response as JSON:", jsonError);
    throw new Error("OCR service returned invalid data. Please try again with a clear image.");
  }

  if (!result.text || result.text.trim() === "") {
    throw new Error("No text detected in the image. Make sure the image is clear and well-lit.");
  }

  let rawText = result.text;

  // Nettoie le résultat si OpenAI renvoie un bloc de code Markdown
  if (rawText.startsWith('```json')) {
    rawText = rawText.replace(/```json\n?/, '').replace(/```$/, '');
  }

  try {
    const parsed: Record<string, unknown> = JSON.parse(rawText);
    console.log("OCR extraction successful:", parsed);
    return parsed;
  } catch (parseError) {
    console.error("Failed to parse extracted JSON:", rawText, parseError);
    throw new Error("OCR extracted text could not be converted to structured data. Make sure the document is readable.");
  }
}


export async function fetchUserPricing<K extends PricingField>(
  userId: string,
  field: K
): Promise<PricingResponse<K>> {
  try {
    const res = await fetch("/api/pricing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, field }),
    });

    const data = await res.json();
    console.log("pricing", data)
    if (!res.ok) {
      console.error("Error fetching pricing:", data.error);
      return { [field]: 0 } as PricingResponse<K>;
    }

    return { [field]: data[field] ?? 0 } as PricingResponse<K>;
  } catch (err) {
    console.error("Error calling pricing API:", err);
    return { [field]: 0 } as PricingResponse<K>;
  }
}
export const base64ToFile = (base64: string, filename: string): File => {
  const arr = base64.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
};

export async function checkProof(taskId: string, userId: string) {
  const res = await fetch("/api/check-proof", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskId, userId }),
  });

  return await res.json();
}

export async function insertEncryptedProof(id: string, encryptedData: object, verificationKey: string, expirationDate: string) {
  const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || "";
  if (!ENCRYPTION_KEY) {
    throw new Error("NEXT_PUBLIC_ENCRYPTION_KEY is not set");
  }
  const encrypted = encryptJson(encryptedData, ENCRYPTION_KEY);
  const res = await fetch("/api/encrypted-proofs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: id,
      encrypted_data: encrypted,
      verification_key: verificationKey,
      expiration_date: expirationDate
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to insert proof");
  return data;
}
// utils/api/encryptedProofs.ts
interface data {
  iv: string;
  authTag: string;
  ciphertext: string;
}
export interface EncryptedProof {
  id: string;
  encrypted_data: data; // JSON structure stored in DB
  created_at: string | null;
}

export interface DecryptedProof {
  id: string;
  data: ZkTask; // decrypted content
  created_at: string | null;
}

export async function getEncryptedProofs(taskId: string) {
  const res = await fetch("/api/encrypted-proofs", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch encrypted proofs");
  }

  const proofs: EncryptedProof[] = await res.json();
  const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || "";
  if (!ENCRYPTION_KEY) {
    throw new Error("NEXT_PUBLIC_ENCRYPTION_KEY is not set");
  }

  // Decrypt each proof
  const decryptedProofs: DecryptedProof[] = proofs.map((proof) => ({
    id: proof.id,
    data: decryptJson(proof.encrypted_data, ENCRYPTION_KEY) as ZkTask,
    created_at: proof.created_at,
  }));
  for (const proof of decryptedProofs) {
    if (taskId == proof.data.taskId) {
      console.log("succes")
      return proof
    }

  }
  return null;
}


export async function getEncryptedProofsKYCKey(key: string) {
  const res = await fetch("/api/encrypted-proofs", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch encrypted proofs");
  }

  const proofs: EncryptedProof[] = await res.json();
  const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || "";
  if (!ENCRYPTION_KEY) {
    throw new Error("NEXT_PUBLIC_ENCRYPTION_KEY is not set");
  }

  // Decrypt each proof
  const decryptedProofs: DecryptedProof[] = proofs.map((proof) => ({
    id: proof.id,
    data: decryptJson(proof.encrypted_data, ENCRYPTION_KEY) as ZkTask,
    created_at: proof.created_at,
  }));
  for (const proof of decryptedProofs) {
    if (key == proof.data.kyc_key) {
      console.log("succes")
      return proof
    }

  }
  return null;
}


export async function DeleteEncryptedProofsKYCKey(key: string) {
  // Fetch all encrypted proofs
  const res = await fetch("/api/encrypted-proofs", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch encrypted proofs");
  }

  const proofs: EncryptedProof[] = await res.json();
  const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || "";
  if (!ENCRYPTION_KEY) {
    throw new Error("NEXT_PUBLIC_ENCRYPTION_KEY is not set");
  };

  // Decrypt proofs
  const decryptedProofs: DecryptedProof[] = proofs.map((proof) => ({
    id: proof.id,
    data: decryptJson(proof.encrypted_data, ENCRYPTION_KEY) as ZkTask,
    created_at: proof.created_at,
  }));

  // Find the matching proof by KYC key
  const match = decryptedProofs.find((proof) => proof.data.kyc_key === key);

  if (match) {
    console.log("✅ Match found, deleting proof:", match.id);

    // DELETE request to your API route
    const deleteRes = await fetch(`/api/encrypted-proofs?id=${match.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    });

    if (!deleteRes.ok) {
      const { error } = await deleteRes.json().catch(() => ({}));
      throw new Error(error || "Failed to delete encrypted proof");
    }

    console.log("🗑️ Encrypted proof deleted successfully");
  } else {
    console.log("No matching proof found.");
  }

  return null;
}
export async function checkAndInsertProof(userid: string, taskId: string) {
  // Step 1: Fetch encrypted proofs
  if (!userid) {
    return null;
  }
  const res = await fetch("/api/encrypted-proofs", {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || "Failed to fetch encrypted proofs");
  }

  const proofs: EncryptedProof[] = await res.json();
  const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || "";
  if (!ENCRYPTION_KEY) {
    throw new Error("NEXT_PUBLIC_ENCRYPTION_KEY is not set");
  };

  // Step 2: Decrypt proofs
  const decryptedProofs: DecryptedProof[] = proofs.map((proof) => ({

    id: proof.id,
    data: decryptJson(proof.encrypted_data, ENCRYPTION_KEY) as ZkTask,
    created_at: proof.created_at,
  }));

  // Step 3: Find proof by taskId
  const matched = decryptedProofs.find((proof) => proof.data.taskId === taskId && userid === proof.id);

  if (!matched) {
    console.log("❌ No proof found for this taskId");
    return null;
  }

  console.log("✅ Proof found and decrypted successfully");

  // Step 4: Encrypt the matched proof again for secure storage
  const encrypted_data = encryptJson(matched.data, ENCRYPTION_KEY);

  // Step 5: Insert the encrypted proof using POST /api/encrypted-proofs
  const insertRes = await fetch("/api/encrypted-proofs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: userid,
      encrypted_data,
    }),
  });

  if (!insertRes.ok) {
    const { error } = await insertRes.json();
    throw new Error(error || "Failed to insert proof");
  }

  console.log("🗃️ Proof inserted successfully");
  return await insertRes.json();
}
export function formatDate(d: string | undefined | null): string {
  if (!d || typeof d !== 'string') {
    throw new Error('Date is required and must be a string');
  }
  const [day, month, year] = d.split("/");
  if (!day || !month || !year) {
    throw new Error(`Invalid date format: ${d}. Expected format: DD/MM/YYYY`);
  }
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}
  export async function upload(file: File) {
    console.log("Starting file upload...", file);

    const fd = new FormData();
    fd.append("file", file);
    console.log("FormData prepared:", fd);

    const r = await fetch("/api/kyc/files", { method: "POST", body: fd });
    console.log("Response received:", r);

    const j = await r.json();
    console.log("Response JSON:", j);

    if (!r.ok) {
        console.error("Upload failed:", j);
        throw j;
    }

    console.log("Upload successful, file_id:", j.file_id);
    return j.file_id as string;
}

export interface EncryptedProofPayload {
  id: string;
  encrypted_data: Record<string, unknown>;
  status?: string;
  User_id?: string;
  Applicant_id?: string;
  Document_id?: string;
}
type EncryptedProofRow = {
  User_id: string | null;
  Applicant_id: string | null;
  email: string | null;
};

type InsertEncryptedProofResponse =
  | { success: true; data: EncryptedProofRow[] }
  | { error: string };


export async function insertEncryptedProofOCR(
  User_id?: string,
  Applicant_id?: string,
  email?:string,
): Promise<InsertEncryptedProofResponse> {
  const res = await fetch("/api/encrypted-proofs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
   
      User_id,
      Applicant_id,
      email,
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to insert encrypted proof");
  }

  return res.json();
}
// utils/updateBalance.ts
export async function updateUserBalance(userId: string, amount: number): Promise<{ success: boolean; balance?: number; message?: string }> {
  try {
    const response = await fetch('/api/updatebalance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId, amount }),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error calling updateBalance API:', error);
    return { success: false, message: 'Network error' };
  }
}
export async function callZkPass(address: string): Promise<KycPayload> {
  if (!address) {
    throw new Error("address is required");
  }

  // Server-side only - use dynamic require
  if (typeof window !== 'undefined') {
    throw new Error("callZkPass can only be used server-side");
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { env } = require("@/lib/config/env");
  const path = env.ZKPASS_API_PATH;
  if (!path) {
    throw new Error("ZKPASS_API_PATH is not defined");
  }

  const url = path + encodeURIComponent(address);

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error?.error || "ZkPass request failed");
  }

  const json = await res.json();
  return json as KycPayload;
}


export async function hashKycPayload(payload: KycPayload): Promise<string> {
  const json = JSON.stringify(payload);
  
  console.log('🔐 Hashing payload:');
  console.log('  - JSON string:', json);
  console.log('  - JSON length:', json.length);
  
  // Use Web Crypto API for browser compatibility
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(json);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    console.log('  - Generated hash:', hash);
    return hash;
  }
  
  // Fallback to Node.js crypto for server-side
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createHash } = require('crypto');
  const hash = createHash("sha256").update(json).digest("hex");
  console.log('  - Generated hash:', hash);
  return hash;
}

/**
 * Encrypt proof with token-derived key
 * Token (64 hex chars) → SHA-256 hash → 32-byte key → AES-256-GCM encryption
 * Returns encrypted data as JSON string for storage in temp_hash column
 */
export function encryptProofWithToken(proof: KycPayload, token: string): string {
  if (!token || token.length !== 64) {
    throw new Error("Invalid token format");
  }

  // Derive 32-byte key from token using SHA-256
  const key = crypto.createHash("sha256").update(token).digest();
  
  // Generate random IV (12 bytes for GCM)
  const iv = crypto.randomBytes(12);
  
  // Encrypt the proof JSON
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const jsonString = JSON.stringify(proof);
  let encrypted = cipher.update(jsonString, "utf8", "base64");
  encrypted += cipher.final("base64");
  
  const authTag = cipher.getAuthTag().toString("base64");
  
  // Return as JSON string for storage
  const encryptedData: EncryptedData = {
    ciphertext: encrypted,
    iv: iv.toString("base64"),
    authTag: authTag,
  };
  
  return JSON.stringify(encryptedData);
}

/**
 * Decrypt proof using token-derived key
 * Token (64 hex chars) → SHA-256 hash → 32-byte key → AES-256-GCM decryption
 */
export function decryptProofWithToken(encryptedProofJson: string, token: string): KycPayload {
  if (!token || token.length !== 64) {
    throw new Error("Invalid token format");
  }

  // Parse encrypted data
  const encryptedData: EncryptedData = JSON.parse(encryptedProofJson);
  
  // Derive 32-byte key from token using SHA-256
  const key = crypto.createHash("sha256").update(token).digest();
  const iv = Buffer.from(encryptedData.iv, "base64");
  const authTag = Buffer.from(encryptedData.authTag, "base64");
  
  // Decrypt
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encryptedData.ciphertext, "base64", "utf8");
  decrypted += decipher.final("utf8");
  
  return JSON.parse(decrypted) as KycPayload;
}

export function calculateAge(dob: string | null): number | null {
  if (!dob) return null;

  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();

  const hasHadBirthdayThisYear =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() &&
      today.getDate() >= birthDate.getDate());

  if (!hasHadBirthdayThisYear) {
    age--;
  }

  return age;
}

// export async function getApplicantData(applicantId: string) {
//   if (!applicantId) throw new Error("applicantId is required");

//   // Use the base URL dynamically or hardcode your domain
//   const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"; // set your dev/prod URL

//   const url = `${baseUrl}/api/kyc/applicants/getAll?applicant_id=${applicantId}`;

//   try {
//     const res = await fetch(url, {
//       method: "GET",
//       headers: {
//         "Content-Type": "application/json",
//       },
//     });

//     if (!res.ok) {
//       const errorData = await res.json();
//       throw new Error(errorData.error || "Failed to fetch applicant data");
//     }

//     const data = await res.json();
//     return data;
//   } catch (err) {
//     console.error("Error fetching applicant data:", err);
//     throw err;
//   }
// }



export async function sendZKPassProofEmail(
  to: string,
  subject: string,
  proof: ZKPassVerification
) {
  try {
    const message = JSON.stringify(proof, null, 2); // pretty-print JSON

    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, message }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send email');
    return { success: true };
  } catch (err) {
    console.error('Error sending email:', err);
    return { success: false, error: String(err) };
  }
}