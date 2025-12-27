'use client';

import { useEffect, useRef, useState } from 'react';
import StepIndicator from '@/app/components/StepIndicator';
import StepTwo from '@/app/components/steps/StepTwo';
import StepThree from '@/app/components/steps/StepThree';
import StepFour from '@/app/components/steps/StepFour';
import Completion from '@/app/components/steps/Completion';
import { useSearchParams } from 'next/navigation';
// Removed decryptValue import - no longer needed
import { motion, AnimatePresence } from 'framer-motion';
import { RiSignalWifiErrorFill } from 'react-icons/ri';
import WonderStarfield from './components/WonderStartField';
import { LivenessCheckRef } from './components/LivenessCheck';
import StepVerification from './components/steps/StepVerification';
import Waiting from './components/steps/Waiting';
import { IoMdContacts } from 'react-icons/io';



export default function Home() {
  const [currentStep, setCurrentStep] = useState(1);
  const searchParams = useSearchParams();
  const [applicant, setapplicant]=useState("")
  const [active, setActive] = useState<string>("Create");
  const [formData, setFormData] = useState({
    email: '',
    FirstName: '',
    LastName: '',
    DateofBirth: '',
    phoneNumber: '',
    documentType: '',
    issuingAuthority: '',
    countryCode: '',
    gender:'',
    frontImage: null as File | null,
    backImage: null as File | null,
    expiryDate: '',
  });

  const [trueuser, settrueuser] = useState(true);
  const [nobalance, setnobalance] = useState(false);
  const [test_env, settest_env] = useState(false);
  const livenessRef = useRef<LivenessCheckRef>(null);
  const [modelReady, setModelReady] = useState(false);
  const Pending = searchParams.get("pending");
  const [loading, setLoading] = useState(false);
  const [platformUserId, setPlatformUserId] = useState<string>(''); // Platform user ID (API key owner)
  const [tokenId, setTokenId] = useState<string>(''); // Token ID for proof retrieval
  const [token, setToken] = useState<string>(''); // Token string for proof retrieval

  useEffect(() => {
    const checkReady = setInterval(() => {
      if (livenessRef.current?.isReady()) {
        setModelReady(true);
        clearInterval(checkReady);
      }
    }, 100); // check every 100ms

    return () => clearInterval(checkReady);
  }, []);

  // Check database first to determine page state based on token
  useEffect(() => {
    const storedToken = localStorage.getItem('zkyc_token');
    const urlToken = searchParams.get("apikey");
    const tokenToUse = urlToken || storedToken;
    
    // If we have a valid token, check database to determine state
    if (tokenToUse && /^[a-f0-9]{64}$/i.test(tokenToUse)) {
      setToken(tokenToUse);
      // Store in localStorage for convenience (but don't rely on it for state)
      if (urlToken) {
        localStorage.setItem('zkyc_token', urlToken);
      }
      
      // Always check database to determine state
      const checkRegistrationStatus = async () => {
        try {
          const response = await fetch('/api/kyc/proof', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: tokenToUse }),
          });
          
          if (!response.ok) {
            // Token invalid or expired - stay in Create
            return;
          }
          
          const data = await response.json();
          
          // If registered is true, user has completed registration - go to Waiting
          if (data.registered === true) {
            // Check if verification failed - allow re-registration
            if (data.failed === true) {
              // Verification failed - clear any flags and allow re-registration
              localStorage.removeItem('zkyc_registration_completed');
              // Stay in Create mode to allow re-registration
              return;
            }
            // Registration exists and is pending or ready - go to Waiting
            setActive("Waiting");
          }
          // If registered is false, user hasn't registered yet - stay in Create
        } catch {
          // If error, user hasn't registered yet - stay in Create
          console.log("Registration check failed, user may not have registered yet");
        }
      };
      
      // Only check if we're in initial Create state
      if (active === "Create") {
        checkRegistrationStatus();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  /*useEffect(() => {
    async function checkStatus() {
      await fetch("/api/twilio-send", {
        method: "POST",
      });
    }
    const isRunning = checkApiStatus();

    setLoading(false)

    checkStatus();
    setLoading(true)
    if (!isRunning) {
      settrueuser(false)

    }

  }, []);*/

  //verification
  console.log(modelReady)
  useEffect(() => {
    const apiKey = searchParams.get("apikey");
    
    // Check if it's a token (64 hex chars) and store it
    if (apiKey && /^[a-f0-9]{64}$/i.test(apiKey)) {
      setToken(apiKey);
      localStorage.setItem('zkyc_token', apiKey);
    }

    if (!apiKey) {
      settrueuser(false);
      setLoading(false);
      return;
    }

    const verifyApiKey = async () => {
      setLoading(true);
      try {
        // Verify API key and get platform user info
        const res = await fetch("/api/verify-api-key", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apikey: apiKey }),
        });

        if (!res.ok) {
          throw new Error(`API error: ${res.status}`);
        }

        const data = await res.json();
        
        if (!data.valid || !data.keyOwner) {
          settrueuser(false);
          setLoading(false);
          return;
        }

        // Store platform user ID for later use (customer_kyc_proofs)
        setPlatformUserId(data.keyOwner.userId);

        // Store token info if it's a token (for proof retrieval)
        if (data.tokenId && data.token) {
          setTokenId(data.tokenId);
          setToken(data.token);
          // Also store in localStorage for refresh persistence
          localStorage.setItem('zkyc_token', data.token);
        } else if (apiKey && /^[a-f0-9]{64}$/i.test(apiKey)) {
          // If it's a token from URL but not returned in response, use it directly
          // Check if it's a token format (64 hex chars)
          setToken(apiKey);
          localStorage.setItem('zkyc_token', apiKey);
        }

        // Determine environment from prefix
        if (data.keyOwner.prefix === "prod_") {
          settest_env(false);
        } else if (data.keyOwner.prefix === "test_") {
          settest_env(true);
        }

        // Check balance using platform user ID
        await checkBalance(data.keyOwner.userId);

      } catch (err) {
        console.error("Error verifying key:", err);
        settrueuser(false);
      } finally {
        setLoading(false);
      }
    };

    async function checkBalance(userId: string) {
      try {
        const res = await fetch("/api/checkbalance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: userId }),
        });

        const data = await res.json();

        if (!data.isPositive) {
          setnobalance(true);
        }
      } catch (err) {
        console.error("Error checking balance:", err);
      }
    }

    verifyApiKey();
  }, [searchParams]);
  console.log(nobalance)
  const handleNext = () => {
    setCurrentStep((prev) => Math.min(prev + 1, 5));
  };
  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const updateFormData = (data: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
  };
  if (loading) {
    return (
      <WonderStarfield className="min-h-screen text-white flex items-center justify-center">
        <div className="flex flex-col items-center space-y-8">
          {/* Orbital Loader */}
          <div className="relative w-24 h-24">

            {/* Single rotating circular line */}
            <motion.div
              className="absolute inset-0"
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: 1.5,
                ease: "linear"
              }}
            >
              <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="url(#gradient)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="60 190"
                />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="100%" stopColor="#ffffff" />
                  </linearGradient>
                </defs>
              </svg>
            </motion.div>

            {/* Outer ring pulse */}
            <motion.div
              className="absolute inset-0 border-2 border-purple-500/20 rounded-full"
              animate={{
                scale: [1, 1.3, 1],
                opacity: [0.3, 0, 0.3]
              }}
              transition={{
                repeat: Infinity,
                duration: 2,
                ease: "easeOut"
              }}
            />
          </div>

          <motion.p
            className="text-white text-lg font-mono font-light tracking-wide"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          >
            Loading…
          </motion.p>
        </div>
      </WonderStarfield>
    );
  }
  if (!trueuser)
    return (
      <WonderStarfield className="min-h-screen text-white flex items-center justify-center">
        <div className="flex flex-col items-center space-y-6">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{
              type: 'spring',
              stiffness: 260,
              damping: 20,
              duration: 0.6
            }}
          >
            <div className="relative">
              <motion.div
                className="absolute inset-0 border-4 border-red-400 rounded-full"
                animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              />

              <div className="relative w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center">
                <RiSignalWifiErrorFill className="text-red-400 text-5xl" />
              </div>
            </div>
          </motion.div>

          <div className="text-center space-y-2">
            <h2 className="text-white text-2xl font-bold">Authentication Error</h2>
            <p className="text-purple-200 text-lg">Wrong or invalid zKYC credentials</p>
          </div>
        </div>
      </WonderStarfield>);
  if (nobalance && !test_env) return (
    <WonderStarfield className="min-h-screen text-white flex items-center justify-center p-4">
      <div className="flex flex-col items-center space-y-6 max-w-md">
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            type: 'spring',
            stiffness: 260,
            damping: 20,
            duration: 0.6
          }}
        >
          <div className="relative">
            <motion.div
              className="absolute inset-0 border-4 border-orange-400 rounded-full"
              animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
            />

            <motion.div
              className="absolute inset-2 border-4 border-yellow-300 rounded-full border-t-transparent"
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
            />

            <div className="relative w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center">
              <IoMdContacts className="text-orange-300 text-5xl" />
            </div>
          </div>
        </motion.div>

        <div className="text-center space-y-3">
          <h2 className="text-white text-2xl font-bold">
            An unexpected error occurred (Error 500)
          </h2>
          <p className="text-purple-200 text-lg leading-relaxed">
            Please contact your customer support for assistance. We apologize for the inconvenience and are here to help.
          </p>
        </div>
      </div>
    </WonderStarfield>);

  return (
    // Main Layout - Responsive
    <WonderStarfield className="min-h-screen hero-bg  ">
      <main className="flex flex-col items-center  justify-center my-auto px-4 min-h-screen w-full pt-8">
        {active === "Create" && (
          <div className='w-full flex flex-col items-center gap-4'>
            {/* Fixed Step Indicator at top */}
            {currentStep <= 3 && (
              <div className="w-full flex items-center  justify-center mb-4 sticky top-8 z-10">
                <StepIndicator currentStep={currentStep} />
              </div>
            )}

            {/* Content container */}
            <div className="w-full flex flex-col  items-center justify-center">
              <AnimatePresence mode="wait">

                {currentStep === 1 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className='w-full md:flex  md:items-center  md:justify-center  '
                  >
                    <StepTwo
                      userId={platformUserId}
                      formData={formData}
                      updateFormData={updateFormData}
                      onNext={handleNext}
                      onPrevious={() => { setActive("Verify")}}
                    />
                  </motion.div>
                )}
                {currentStep === 2 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className='w-full md:flex  md:items-center  md:justify-center  '
                  >
                    <StepThree onNext={handleNext} onPrevious={handlePrevious} />


                  </motion.div>
                )}
                {currentStep === 3 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className='w-full md:flex  md:items-center  md:justify-center  '
                  >
                    <StepFour
                      onNext={handleNext}
                      onPrevious={handlePrevious}
                      userId={platformUserId}
                      formData={formData}
                      test_env={test_env}
                      setapplicant={setapplicant}
                      tokenId={tokenId}
                      />



                  </motion.div>
                )}
                {currentStep === 4 && (
                  <motion.div
                    key="step5"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.4 }}
                                        className='w-full md:flex  md:items-center  md:justify-center  '

                  >
                    <Completion
                      applicant_id={applicant}
                      formData={formData}
                      Pending={Pending ?? ''}
                      token={token}
                      onNext={() => { setActive("Waiting") }} />
                  </motion.div>
                )}



              </AnimatePresence>
            </div>
          </div>
        )}
        {active === "Verify" && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <StepVerification
                userId={platformUserId}
                token={token}
                setActive={setActive}

              />
            </motion.div>
          </>
        )}
        {active === "Waiting" && (
          <>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Waiting
                token={token}
                onProofReady={(proof) => {
                  // Proof is ready - could show success message or redirect
                  console.log("Proof ready:", proof);
                  // Optionally set state to show proof or redirect
                }}
                applicant={applicant}
                pending={Pending}
              />
            </motion.div>
          </>
        )}
      </main>
    </WonderStarfield>
  );
}