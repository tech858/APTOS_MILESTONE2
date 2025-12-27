import {
  Ed25519PrivateKey,
  Ed25519PublicKey,
  AccountAddress,
  Aptos,
  AptosConfig,
  Network,
  NetworkToNetworkName,
  Account,
  InputViewFunctionData,
} from '@aptos-labs/ts-sdk';
import nacl from 'tweetnacl';

// Get network from environment (default to testnet)
const getNetwork = (): Network => {
  const networkEnv = process.env.NEXT_PUBLIC_APTOS_NETWORK || 'testnet';
  if (networkEnv === 'mainnet') {
    return NetworkToNetworkName[Network.MAINNET];
  }
  return NetworkToNetworkName[Network.TESTNET];
};

const APTOS_NETWORK: Network = getNetwork();
const config = new AptosConfig({ network: APTOS_NETWORK });
const aptos = new Aptos(config);

const PRIVATE_KEY = process.env.APTOS_PRIVATE_KEY || '';
const MODULE_ADDRESS = process.env.NEXT_PUBLIC_APTOS_MODULE_ADDRESS || '';
const MODULE_NAME = 'ZKYCCommitment';

const getSigner = () => {
  if (!PRIVATE_KEY) {
    throw new Error('APTOS_PRIVATE_KEY is not set');
  }
  const privateKey = new Ed25519PrivateKey(PRIVATE_KEY);
  return Account.fromPrivateKey({ privateKey });
};

/**
 * Helper function to convert hex string to Uint8Array
 * Reusable utility for hex string parsing
 */
function hexToBytes(hex: string): Uint8Array {
  const cleanHex = hex.startsWith('0x') ? hex.slice(2) : hex;
  // Convert hex string to Uint8Array
  return new Uint8Array(cleanHex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
}

// Publish commitment on-chain
export const publishCommitment = async (
  hash: number[],
  issuerId: number,
  validityWindow: number
): Promise<string> => {
  if (!MODULE_ADDRESS) {
    throw new Error('NEXT_PUBLIC_APTOS_MODULE_ADDRESS is not set');
  }

  const signer = getSigner();
  
  console.log(`   Building transaction...`);
  console.log(`      Function: ${MODULE_ADDRESS}::${MODULE_NAME}::publish_commitment`);
  console.log(`      Sender: ${signer.accountAddress.toString()}`);

  const txn = await aptos.transaction.build.simple({
    sender: signer.accountAddress,
    data: {
      function: `${MODULE_ADDRESS}::${MODULE_NAME}::publish_commitment`,
      typeArguments: [],
      functionArguments: [hash, issuerId, validityWindow],
    },
  });

  console.log(`   Signing and submitting transaction...`);
  const committedTxn = await aptos.signAndSubmitTransaction({
    signer,
    transaction: txn,
  });

  console.log(`   Waiting for transaction confirmation...`);
  await aptos.waitForTransaction({ transactionHash: committedTxn.hash });
  return committedTxn.hash;
};

// Verify commitment exists on-chain
export const verifyCommitment = async (hash: number[]): Promise<boolean> => {
  if (!MODULE_ADDRESS) {
    return false;
  }

  const payload: InputViewFunctionData = {
    function: `${MODULE_ADDRESS}::${MODULE_NAME}::verify`,
    typeArguments: [],
    functionArguments: [hash],
  };

  try {
    const result = await aptos.view({ payload });
    return result[0] as boolean;
  } catch {
    return false;
  }
};

// Get commitment details
export const getCommitment = async (hash: number[]) => {
  if (!MODULE_ADDRESS) {
    return null;
  }

  const payload: InputViewFunctionData = {
    function: `${MODULE_ADDRESS}::${MODULE_NAME}::get_commitment`,
    typeArguments: [],
    functionArguments: [hash],
  };

  try {
    const result = await aptos.view({ payload });
    return result[0];
  } catch {
    return null;
  }
};

/**
 * Verify Ed25519 signature for user binding message
 * @param fullMessage - The full message that was actually signed by the wallet (includes prefix, address, chain ID, etc.)
 * @param signature - The Ed25519 signature in hex format
 * @param publicKey - The public key in hex format
 * @param walletAddress - The wallet address for address verification
 */
export async function verifyUserSignature(
  fullMessage: string,
  signature: string,
  publicKey: string,
  walletAddress: string
): Promise<boolean> {
  try {
    // Validate inputs
    if (typeof signature !== 'string' || typeof publicKey !== 'string') {
      throw new Error('Signature and public key must be hex strings');
    }

    // Convert fullMessage to bytes (this is what was actually signed by the wallet)
    const messageBytes = new TextEncoder().encode(fullMessage);
    
    // Convert hex strings to Uint8Array using reusable helper
    const sigBytes = hexToBytes(signature);
    const pubKeyBytes = hexToBytes(publicKey);
    
    // Verify signature using tweetnacl (standard Ed25519 verification)
    const isValid = nacl.sign.detached.verify(messageBytes, sigBytes, pubKeyBytes);
    
    if (!isValid) {
      return false;
    }
    
    // Verify public key matches wallet address using Aptos SDK
    const pubKey = new Ed25519PublicKey(pubKeyBytes);
    const derivedAddress = pubKey.authKey().derivedAddress();
    const providedAddress = AccountAddress.fromString(walletAddress);
    
    return derivedAddress.toString() === providedAddress.toString();
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

export { aptos, getSigner };

