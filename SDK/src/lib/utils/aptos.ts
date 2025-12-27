/**
 * Generate commitment hash from proof data
 * Matches backend logic: SHA256(task:timestamp:validator:data)
 */
export async function generateCommitmentHash(proof: {
  task: string;
  result: { verify_timestamp: number; data: string };
  validatorAddress: string;
}): Promise<string> {
  const input = `${proof.task}:${proof.result.verify_timestamp}:${proof.validatorAddress}:${proof.result.data}`;
  
  // Use Web Crypto API for browser
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return '0x' + hashHex;
}

/**
 * Generate a random nonce for signature binding
 */
export function generateNonce(): string {
  // Use Web Crypto API for browser
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

