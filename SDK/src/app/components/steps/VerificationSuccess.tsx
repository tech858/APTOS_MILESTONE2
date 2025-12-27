import { motion } from "framer-motion";
import Image from "next/image";

interface VerificationSuccessProps {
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
  onGoBack: () => void;
}

export default function VerificationSuccess({ proofData, onGoBack }: VerificationSuccessProps) {
  const isCommitted = !!(proofData?.commitmentHash && proofData?.transactionHash);
  const network = process.env.NEXT_PUBLIC_APTOS_NETWORK || 'testnet';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, type: "spring" }}
      className="
        w-full 
        md:w-xl 
        flex flex-col 
        items-center 
        gap-6
        rounded-2xl 
        bg-white/5 
        backdrop-blur-xl 
        border border-white/10 
        shadow-xl  
        py-6 px-6 
      "
    >
      <Image src="/abstractShape.svg" alt="Abstract shape" width={180} height={180} className="w-36 md:w-44 mb-2" />

      <div className="flex flex-col items-center justify-center gap-2">
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="text-3xl md:text-5xl font-bold mb-2 text-white text-center whitespace-nowrap"
        >
          Verification Successful!
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="text-gray-300 text-center text-base md:text-lg mb-4"
        >
          Your proof has been verified and matches our records.
        </motion.p>

        {/* Proof Details */}
        {proofData && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="w-full bg-white/5 border border-white/10 rounded-xl p-4 space-y-2"
          >
            {proofData.applicantId && (
              <div className="text-sm">
                <span className="text-gray-400">Applicant ID: </span>
                <span className="text-white">{proofData.applicantId}</span>
              </div>
            )}
            {proofData.email && (
              <div className="text-sm">
                <span className="text-gray-400">Email: </span>
                <span className="text-white">{proofData.email}</span>
              </div>
            )}
            {isCommitted && (
              <div className="mt-4 pt-4 border-t border-white/10">
                <p className="text-xs text-gray-400 mb-2">Blockchain Commitment:</p>
                {proofData.commitmentHash && (
                  <div className="text-xs mb-1">
                    <span className="text-gray-400">Commitment: </span>
                    <span className="text-white font-mono break-all">{proofData.commitmentHash.slice(0, 20)}...</span>
                  </div>
                )}
                {proofData.transactionHash && (
                  <a
                    href={`https://explorer.aptoslabs.com/txn/${proofData.transactionHash}?network=${network}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-purple-400 hover:text-purple-300 underline"
                  >
                    View on Aptos Explorer
                  </a>
                )}
              </div>
            )}
          </motion.div>
        )}
      </div>

      <div className="w-full flex flex-col gap-3 mt-2">
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          onClick={onGoBack}
          className="
            w-full 
            text-md 
            bg-white 
            text-black  
            py-4 
            rounded-xl  
            transition-all 
            duration-200 
            font-semibold 
            flex items-center justify-center gap-2 
            border border-purple-400/20
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          Go Back
        </motion.button>

        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="font-light text-sm md:text-md text-white text-center mt-1"
        >
          Powered by zKpass & zKYC
        </motion.h2>
      </div>
    </motion.div>
  );
}

