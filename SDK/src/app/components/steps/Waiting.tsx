'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { KycPayload } from '@/types/three';
import Image from "next/image";
import { generateCommitmentHash, generateNonce } from '@/lib/utils/aptos';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { WalletSelector } from '@/components/WalletSelector';

interface WaitingProps {
  token: string;
  onProofReady: (proof: KycPayload) => void;
  applicant: string;
  pending: string | null;
}

type Step = 'waiting' | 'ready' | 'signing' | 'committed' | 'error';

export default function Waiting({ token, onProofReady, applicant }: WaitingProps) {
  const { connected, account, signMessage } = useWallet();
  const [status, setStatus] = useState<Step>('waiting');
  const [message, setMessage] = useState('Verification in underway...');
  const [proof, setProof] = useState<KycPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [signing, setSigning] = useState(false);
  const [showWalletSelector, setShowWalletSelector] = useState(false);
  const [commitmentResult, setCommitmentResult] = useState<{
    commitmentHash: string;
    transactionHash: string;
  } | null>(null);

  const walletAddress = account?.address 
    ? (typeof account.address === 'string' ? account.address : account.address.toString())
    : null;

  // Check proof status on mount
  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Token not found. Please restart the verification process.');
      return;
    }

    checkProofStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);


  const checkProofStatus = async () => {
    if (!token) return;

    setLoading(true);
    setMessage('Checking status...');
    try {
      const response = await fetch('/api/kyc/proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
        cache: 'no-store',
      });

      const data = await response.json();

      if (data.ready && data.proof) {
        setProof(data.proof);
        
        // Check if already committed
        if (data.isCommitted && data.transactionHash) {
          setCommitmentResult({
            commitmentHash: data.commitmentHash,
            transactionHash: data.transactionHash,
          });
          setStatus('committed');
          setMessage('Your proof has already been committed to the blockchain. You can download it below.');
          onProofReady(data.proof);
        } else {
          setStatus('ready');
          setMessage('Verification is completed. Please sign with your Aptos wallet to bind your proof.');
          onProofReady(data.proof);
        }
      } else {
        setStatus('waiting');
        setMessage(data.message || 'Verification in underway...');
      }
    } catch (error) {
      console.error('Error checking proof:', error);
      setStatus('error');
      setMessage('An error occurred while checking for your proof. Please try again.');
    } finally {
      setLoading(false);
    }
  };


  const handleSignAndCommit = async () => {
    if (!proof || !walletAddress || !connected) {
      setShowWalletSelector(true);
      return;
    }

    setSigning(true);
    setStatus('signing');
    setMessage('Please approve the signature in your wallet...');

    try {
      // Generate commitment hash
      const commitmentHash = await generateCommitmentHash(proof.data);
      const timestamp = Math.floor(Date.now() / 1000);
      const nonce = generateNonce();

      // Create binding message
      const bindingMessage = {
        commitment_hash: commitmentHash,
        wallet_address: walletAddress,
        timestamp: timestamp,
        nonce: nonce,
      };

      const messageText = `zKYC Verification Binding

I confirm that I have successfully completed zKYC verification and consent to bind this verification to my Aptos wallet.

Commitment: ${commitmentHash}
Wallet: ${walletAddress}
Timestamp: ${timestamp}
Nonce: ${nonce}`;

      // Use wallet adapter's signMessage
      setMessage('Waiting for wallet signature...');
      const signatureResponse = await signMessage({
        message: messageText,
        nonce: nonce,
      });

      if (!signatureResponse) {
        throw new Error('Signature was cancelled or failed');
      }

      setMessage('Verifying signature and committing to blockchain...');

      const publicKey = Array.isArray(account?.publicKey) 
        ? account.publicKey[0] 
        : account?.publicKey || '';
      
      const signatureValue = signatureResponse.signature;
      const fullMessage = signatureResponse.fullMessage || messageText;

      // Prepare user signature object
      const userSignature = {
        wallet_address: walletAddress,
        signature: signatureValue,
        public_key: publicKey,
        binding_message: bindingMessage,
        signature_type: typeof signatureValue === 'string' ? 'native' : 'keyless',
        fullMessage: fullMessage,
      };

      // Get applicant data from proof or token
      const proofResponse = await fetch('/api/kyc/proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      
      if (!proofResponse.ok) {
        const errorData = await proofResponse.json();
        throw new Error(errorData.error || 'Failed to fetch proof data');
      }
      
      const proofData = await proofResponse.json();

      // Ensure applicantId is available - try multiple sources
      const applicantId = applicant || proofData.applicantId || null;
      if (!applicantId) {
        console.error('Applicant ID not found. Available data:', {
          applicantProp: applicant,
          proofDataApplicantId: proofData.applicantId,
          proofData: proofData,
        });
        throw new Error('Applicant ID is required but not found. Please contact support.');
      }

      // Validate proof structure
      if (!proof.data || !proof.data.task || !proof.data.result || !proof.data.validatorAddress) {
        throw new Error('Invalid proof structure');
      }

      // Validate userSignature
      if (!userSignature || !userSignature.wallet_address || !userSignature.signature) {
        throw new Error('Invalid user signature structure');
      }

      // The API expects: { task, result: { verify_timestamp, data }, validatorAddress }
      // proof.data already has this structure (since generateCommitmentHash works with it)
      const commitPayload = {
        proof: proof.data,
        userSignature: userSignature,
        applicantId: applicantId,
        userId: proofData.userId || proofData.zkData?.userId || applicantId,
        email: proofData.email || null,
      };

      console.log('Sending commit request:', {
        hasProof: !!commitPayload.proof,
        hasUserSignature: !!commitPayload.userSignature,
        applicantId: commitPayload.applicantId,
        proofStructure: {
          hasTask: !!commitPayload.proof.task,
          hasResult: !!commitPayload.proof.result,
          hasValidatorAddress: !!commitPayload.proof.validatorAddress,
        },
      });

      const commitResponse = await fetch('/api/aptos/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commitPayload),
      });

      if (!commitResponse.ok) {
        const error = await commitResponse.json();
        // Show user-friendly error message
        const errorMessage = error.error || 'Unable to complete the commitment process';
        throw new Error(errorMessage);
      }

      const result = await commitResponse.json();
      setCommitmentResult({
        commitmentHash: result.commitmentHash,
        transactionHash: result.transactionHash,
      });
      setStatus('committed');
      setMessage('Proof committed to Aptos blockchain successfully!');
    } catch (error) {
      console.error('Error signing and committing:', error);
      setStatus('ready');
      // Show user-friendly error message
      const errorMessage = error instanceof Error ? error.message : 'Unable to complete the process';
      // Make error messages more user-friendly
      const friendlyMessage = errorMessage.includes('Unable to') || errorMessage.includes('error occurred')
        ? errorMessage
        : 'Something went wrong. Please try again.';
      setMessage(friendlyMessage);
    } finally {
      setSigning(false);
    }
  };

  const handleDownloadProof = () => {
    if (!proof) return;

    const dataStr = JSON.stringify(proof, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kyc-proof-${new Date().toISOString()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRefresh = () => {
    checkProofStatus();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full md:w-xl  h-sm   flex flex-col items-center justify-center gap-2  rounded-2xl py-10 px-8 mb-4"
    >
      <div className="w-full md:h-full">
        {/* Waiting State */}
        {status === 'waiting' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, type: "spring" }}
            className="w-full flex flex-col items-center justify-between gap-15 rounded-lg  bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl p-8 mx-auto"
          >
            <div className=" w-full flex flex-col items-center gap-1  mx-auto">
              <Image src="/abstractShape.svg" alt="Abstract shape" width={120} height={20} />
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="text-lg  font-bold text-white"
              >
                zKYC Submition Completed!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.25 }}
                className="text-gray-300 text-center text-sm"
              >
                {message}
              </motion.p>
            </div>
            <div className='w-full  flex flex-col  items-center gap-3'>
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="w-3/4 h-full bg-white text-black py-1.5 rounded-md flex items-center justify-center gap-1.5 text:xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className=" border-2 border-white border-t-transparent rounded-full text-sm"
                    />
                    Checking...
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <p className='text-sm'>Check Status</p>
                  </>
                )}
              </button>
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="font-light text-[10px] md:text-xs text-white"
              >
                Powered by zKpass & zKYC
              </motion.h2>
            </div>
          </motion.div>
        )}

        {/* Ready State - Show Signing UI */}
        {(status === 'ready' || status === 'signing') && proof && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, type: "spring" }}
            className="w-full flex flex-col items-center justify-between gap-15 rounded-lg  bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl p-8 mx-auto"
          >
            <div className=" w-full flex flex-col items-center gap-1  mx-auto">
              <Image src="/abstractShape.svg" alt="Abstract shape" width={120} height={20} />
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="text-lg  font-bold text-white"
              >
                zKYC Verification Completed!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.25 }}
                className="text-gray-300 text-center text-sm"
              >
                {message}
              </motion.p>
            </div>
            <div className='w-full flex flex-col items-center gap-3'>
              {showWalletSelector ? (
                <div className="w-full">
                  <button
                    onClick={() => setShowWalletSelector(false)}
                    className="mb-4 text-sm text-gray-400 hover:text-white"
                  >
                    ← Back
                  </button>
                  <WalletSelector onClose={() => setShowWalletSelector(false)} />
                </div>
              ) : !connected ? (
                <button
                  onClick={() => setShowWalletSelector(true)}
                  className="w-full bg-white text-black py-4 rounded-xl flex items-center justify-center gap-2 text-base font-semibold"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  Select Wallet
                </button>
              ) : (
                <>
                  <div className="w-full text-center text-sm text-gray-400 mb-2">
                    Wallet: {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
                  </div>
                  <button
                    onClick={handleSignAndCommit}
                    disabled={signing}
                    className="w-full bg-white text-black py-4 rounded-xl flex items-center justify-center gap-2 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {signing ? (
                      <>
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                          className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                        />
                        Signing & Committing...
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        Sign & Commit to Aptos
                      </>
                    )}
                  </button>
                </>
              )}
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="font-light text-[10px] md:text-xs text-white"
              >
                Powered by zKpass & zKYC
              </motion.h2>
            </div>
          </motion.div>
        )}

        {/* Committed State - Show Download */}
        {status === 'committed' && commitmentResult && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, type: "spring" }}
            className="w-full flex flex-col items-center justify-between gap-15 rounded-lg  bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl p-8 mx-auto"
          >
            <div className=" w-full flex flex-col items-center gap-1  mx-auto">
              <Image src="/abstractShape.svg" alt="Abstract shape" width={120} height={20} />
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="text-lg  font-bold text-white"
              >
                Proof Committed to Aptos!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.25 }}
                className="text-gray-300 text-center text-sm"
              >
                {message}
              </motion.p>
              {commitmentResult.transactionHash && (
                <a
                  href={`https://explorer.aptoslabs.com/txn/${commitmentResult.transactionHash}?network=${process.env.NEXT_PUBLIC_APTOS_NETWORK || 'testnet'}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-400 hover:text-purple-300 text-xs mt-2 underline"
                >
                  View on Aptos Explorer
                </a>
              )}
            </div>
            <div className='w-full flex flex-col items-center gap-3'>
              <button
                onClick={handleDownloadProof}
                className="w-full bg-white text-black py-4 rounded-xl flex items-center justify-center gap-2 text-base font-semibold"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download Proof
              </button>
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="font-light text-[10px] md:text-xs text-white"
              >
                Powered by zKpass & zKYC
              </motion.h2>
            </div>
          </motion.div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, type: "spring" }}
            className="w-full flex flex-col items-center justify-between gap-15 rounded-lg  bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl p-8 mx-auto"
          >
            <div className=" w-full flex flex-col items-center gap-1  mx-auto">
              <Image src="/abstractShape.svg" alt="Abstract shape" width={120} height={20} />
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="text-lg  font-bold text-white"
              >
                zKYC Submition Completed!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.25 }}
                className="text-gray-300 text-center text-sm"
              >
                {message}
              </motion.p>
            </div>
            <div className='w-full flex flex-col  items-center gap-3'>
              <button
                onClick={handleRefresh}
                className="w-full bg-white text-black py-4 rounded-xl flex items-center justify-center gap-2 text-base font-semibold"
              >
                Refresh Page
              </button>
              <motion.h2
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.25 }}
                className="font-light text-[10px] md:text-xs text-white"
              >
                Powered by zKpass & zKYC
              </motion.h2>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
