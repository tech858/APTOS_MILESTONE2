import crypto from "crypto";
import CryptoJS from "crypto-js";

// Utility to ensure a 32-byte key (AES-256 requires 32 bytes)
function deriveKey(keyString: string): Buffer {
  return crypto.createHash("sha256").update(keyString).digest();
}

// Structure of the encrypted object
export interface EncryptedData {
  ciphertext: string;
  iv: string;
  authTag: string;
}

// Encrypt JSON object
export function encryptJson(obj: object, keyString: string): EncryptedData {
  const key = deriveKey(keyString);
  const iv = crypto.randomBytes(12); // 12 bytes = recommended for GCM

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const jsonString = JSON.stringify(obj);
  let encrypted = cipher.update(jsonString, "utf8", "base64");
  encrypted += cipher.final("base64");

  const authTag = cipher.getAuthTag().toString("base64");

  return {
    ciphertext: encrypted,
    iv: iv.toString("base64"),
    authTag: authTag,
  };
}

// Decrypt JSON object
export function decryptJson(encryptedData: EncryptedData, keyString: string): object {
  const key = deriveKey(keyString);
  const iv = Buffer.from(encryptedData.iv, "base64");
  const authTag = Buffer.from(encryptedData.authTag, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedData.ciphertext, "base64", "utf8");
  decrypted += decipher.final("utf8");

  return JSON.parse(decrypted);
}

export function decryptValue(ciphertext: string): string {
  // Access NEXT_PUBLIC_ variable directly from process.env (client-safe)
  const SECRET = process.env.NEXT_PUBLIC_ENCRYPT_SECRET || "";

  if (!SECRET) {
    console.error("NEXT_PUBLIC_ENCRYPT_SECRET is not set");
    return "";
  }

  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET);

    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (e) {
    console.error("Decryption error:", e);
    return "";
  }
}