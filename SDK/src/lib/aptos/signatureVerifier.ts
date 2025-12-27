import { verifyUserSignature } from './aptosClient';

export interface UserSignature {
  wallet_address: string;
  signature: string | object;
  public_key?: string;
  binding_message: {
    commitment_hash: string;
    wallet_address: string;
    timestamp: number;
    nonce: string;
  };
  signature_type?: string;
  fullMessage?: string;
}

export enum SignatureType {
  KEYLESS = 'keyless',
  NATIVE = 'native',
  UNKNOWN = 'unknown'
}

export interface VerificationResult {
  valid: boolean;
  type: SignatureType;
  error?: string;
}

export class SignatureVerifier {
  /**
   * Detect signature type from the signature data
   */
  static detectType(signature: string | object, signature_type?: string): SignatureType {
    if (signature_type === 'keyless' || (typeof signature === 'object' && signature !== null)) {
      return SignatureType.KEYLESS;
    }
    if (typeof signature === 'string') {
      return SignatureType.NATIVE;
    }
    return SignatureType.UNKNOWN;
  }

  /**
   * Validate signature structure
   */
  static validateStructure(sig: UserSignature): { valid: boolean; error?: string } {
    if (!sig.wallet_address || !sig.signature || !sig.binding_message) {
      return { valid: false, error: 'Missing required fields: wallet_address, signature, binding_message' };
    }
    if (!sig.binding_message.commitment_hash) {
      return { valid: false, error: 'binding_message must contain commitment_hash' };
    }
    return { valid: true };
  }

  /**
   * Verify native wallet signature (Ed25519)
   */
  static async verifyNative(
    signature: string,
    publicKey: string,
    walletAddress: string,
    fullMessage?: string,
    bindingMessage?: {
      commitment_hash: string;
      wallet_address: string;
      timestamp: number;
      nonce: string;
    }
  ): Promise<{ valid: boolean; error?: string }> {
    let messageToVerify: string;
    
    if (fullMessage) {
      messageToVerify = fullMessage;
    } else if (bindingMessage) {
      // Fallback reconstruction
      messageToVerify = `zKYC Verification Binding

I confirm that I have successfully completed zKYC verification and consent to bind this verification to my Aptos wallet.

Commitment: ${bindingMessage.commitment_hash}
Wallet: ${bindingMessage.wallet_address}
Timestamp: ${bindingMessage.timestamp}
Nonce: ${bindingMessage.nonce}`;
    } else {
      return { valid: false, error: 'Cannot verify: missing fullMessage or bindingMessage' };
    }

    try {
      const isValid = await verifyUserSignature(
        messageToVerify,
        signature,
        publicKey,
        walletAddress
      );
      
      if (!isValid) {
        return { valid: false, error: 'Signature verification failed. Signature is invalid or does not match the wallet address.' };
      }
      
      return { valid: true };
    } catch (error) {
      return { valid: false, error: `Verification error: ${error instanceof Error ? error.message : 'Unknown error'}` };
    }
  }

  /**
   * Verify keyless account signature
   * TODO: Implement actual verification (currently just validates structure)
   * Note: Currently trusts client-side validation from wallet adapter
   */
  static verifyKeyless(signature: object): { valid: boolean; error?: string } {
    // Currently trusts client-side validation
    // TODO: Implement JWT verification for keyless accounts
    if (!signature || typeof signature !== 'object') {
      return { valid: false, error: 'Invalid keyless signature format' };
    }
    // Return valid but note that full verification is not implemented
    return { valid: true };
  }

  /**
   * Main verification entry point
   */
  static async verify(userSignature: UserSignature): Promise<VerificationResult> {
    // Validate structure
    const structureCheck = this.validateStructure(userSignature);
    if (!structureCheck.valid) {
      return { valid: false, type: SignatureType.UNKNOWN, error: structureCheck.error };
    }

    // Detect type
    const type = this.detectType(userSignature.signature, userSignature.signature_type);

    // Verify based on type
    if (type === SignatureType.NATIVE) {
      if (!userSignature.public_key) {
        return { valid: false, type, error: 'Native wallet signature requires public_key' };
      }
      const result = await this.verifyNative(
        userSignature.signature as string,
        userSignature.public_key,
        userSignature.wallet_address,
        userSignature.fullMessage,
        userSignature.binding_message
      );
      return { valid: result.valid, type, error: result.error };
    } else if (type === SignatureType.KEYLESS) {
      const result = this.verifyKeyless(
        userSignature.signature as object
      );
      return { valid: result.valid, type, error: result.error };
    } else {
      return { valid: false, type, error: 'Invalid signature format. Expected string (native wallet) or object (keyless account).' };
    }
  }
}

