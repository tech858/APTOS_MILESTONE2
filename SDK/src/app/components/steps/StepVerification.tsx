import { useState } from 'react';
import { motion } from 'framer-motion';
import { compareHashWithUser, hashKycPayload } from '@/lib/page-modules/modules';
import { KycPayload } from '@/types/three';
import VerificationSuccess from './VerificationSuccess';
import VerificationFailure from './VerificationFailure';

interface StepVerificationProps {
  userId: string,
  token: string,
  setActive: (step: string) => void;
}

type VerificationState = 'upload' | 'verifying' | 'success' | 'failure';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function StepVerification({ userId, token, setActive }: StepVerificationProps) {
  const [uploadError, setUploadError] = useState<string>('');
  const [jsonData, setJsonData] = useState<KycPayload | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [verificationState, setVerificationState] = useState<VerificationState>('upload');
  const [verificationError, setVerificationError] = useState<string>('');
  const [proofData, setProofData] = useState<{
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
  } | null>(null);
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset state
    setUploadError('');
    setJsonData(null);
    setFileName('');

    // Validate file
    if (!file.name.endsWith('.json')) {
      setUploadError('Please upload a JSON file');
      return;
    }

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const data = JSON.parse(content);

        setJsonData(data);
        setUploadError('');
      } catch (error) {
        setUploadError('Invalid JSON file format');
        console.error(error)
        setFileName('');
      }
    };

    reader.onerror = () => {
      setUploadError('Error reading file');
      setFileName('');
    };

    reader.readAsText(file);
  };

  async function handleVerification() {
    if (!jsonData) { // Remove userId check
      setVerificationError('Missing JSON data for verification');
      return;
    }

    setVerificationState('verifying');
    setVerificationError('');

    try {
      const hash = await hashKycPayload(jsonData);
      console.log('📤 Uploaded JSON hash:', hash);
      const result = await compareHashWithUser(hash, userId);
      console.log('🔍 Comparison result:', result);

      if (result.match && result.proofData) {
        setProofData(result.proofData);
        setVerificationState('success');
      } else {
        setVerificationState('failure');
      }
    } catch (error) {
      console.error('Verification error:', error);
      setVerificationError(error instanceof Error ? error.message : 'An error occurred during verification');
      setVerificationState('failure');
    }
  }

  const handleTryAgain = () => {
    setVerificationState('upload');
    setJsonData(null);
    setFileName('');
    setUploadError('');
    setVerificationError('');
    setProofData(null);
  };

  const handleGoBack = () => {
    setActive("Create");
  };

  const resetFile = () => {
    setJsonData(null);
    setFileName('');
    setUploadError('');
  };

  // Show success component
  if (verificationState === 'success' && proofData) {
    return <VerificationSuccess proofData={proofData} onGoBack={handleTryAgain} />;
  }

  // Show failure component
  if (verificationState === 'failure') {
    return <VerificationFailure onTryAgain={handleTryAgain} onGoBack={handleTryAgain} />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-2xl mx-auto"
    >
      <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl py-4 px-8 sm:px-10 lg:p-12 relative">
        
        {/* Back Button */}
        <button
          onClick={handleGoBack}
          className="absolute bottom-4 left-4 p-2 pl-3 pr-4 flex items-center gap-2 rounded-xl hover:text-white font-bold"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Go back
        </button>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="text-center mb-10 "
        >
          <h1 className="text-3xl sm:text-4xl font-bold mb-3 bg-gradient-to-r from-white via-purple-100 to-purple-200 bg-clip-text text-transparent">
            Verify Existing Proof
          </h1>
          <p className="text-gray-300 text-lg">
            Upload your JSON file to access your verification
          </p>
        </motion.div>

        {/* Upload or Preview Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <div className="mb-10">

            {/* ==============================
                UPLOAD UI (ONLY if no file)
               ============================== */}
            {!jsonData && (
              <div className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="json-upload"
                />

                <label
                  htmlFor="json-upload"
                  className="flex flex-col items-center justify-center gap-4 w-full px-8 py-16 
                  bg-white/5 border-2 border-dashed border-white/20 hover:border-purple-500/50 
                  rounded-2xl cursor-pointer transition-all backdrop-blur-sm group"
                >
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-500/20 to-purple-600/20 
                      rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <svg className="w-10 h-10 text-purple-400 group-hover:text-purple-300 transition-colors"
                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>

                  <div className="text-center">
                    <span className="text-xl text-gray-200 font-semibold block mb-2">Upload JSON File</span>
                    <span className="text-sm text-gray-400">Click or drag and drop your JSON file here</span>
                  </div>
                </label>
              </div>
            )}

            {/* Error Message */}
            {uploadError && (
              <motion.p
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-red-400 mt-4 flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-3"
              >
                {uploadError}
              </motion.p>
            )}

            {/* ==============================
                PREVIEW UI (ONLY if file selected)
               ============================== */}
            {!uploadError && jsonData && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 bg-green-500/10 border border-green-500/20 rounded-lg p-4"
              >
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm text-green-400 font-semibold">
                    File loaded: {fileName}
                  </p>

                  {/* Remove File Button */}
                  <button
                    onClick={resetFile}
                    className="text-white text-sm font-medium"
                  >
                    X
                  </button>
                </div>

                {/* JSON Preview */}
                <div className="bg-black/30 rounded-lg p-4 max-h-64 overflow-auto mt-2 ">
                  <pre className="text-xs text-gray-300 whitespace-pre-wrap break-words">
                    {JSON.stringify(jsonData, null, 2)}
                  </pre>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleVerification}
                  disabled={verificationState === 'verifying'}
                  className="w-full bg-white/5 border border-white/20 text-white py-4 rounded-xl  
                    flex items-center justify-center gap-2 text-base font-semibold mt-8 disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm"
                >
                  {verificationState === 'verifying' ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                      />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Continue
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </>
                  )}
                </motion.button>
              </motion.div>
            )}

            {/* Verifying State */}
            {verificationState === 'verifying' && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 bg-white/5 border border-white/20 rounded-lg p-8 flex flex-col items-center justify-center gap-4 backdrop-blur-sm"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-12 h-12 border-4 border-white/40 border-t-transparent rounded-full"
                />
                <p className="text-white font-semibold">Verifying your proof...</p>
              </motion.div>
            )}

            {/* Verification Error */}
            {verificationError && (
              <motion.p
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-red-400 mt-4 flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-3"
              >
                {verificationError}
              </motion.p>
            )}

          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
