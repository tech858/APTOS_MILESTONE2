import LivenessCheck, { LivenessCheckRef } from '@/app/components/LivenessCheck';
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { createApplicant } from '@/lib/kyc';
import {  upload, updateUserBalance } from '@/lib/page-modules/modules';
import {  Payload } from '@/types/three';





interface StepFourProps {
  userId: string;
  formData: {
    FirstName: string,
    LastName: string,
    DateofBirth: string,
    email: string,
    gender:string;
    documentType: string;
    issuingAuthority: string;
    frontImage: File | null;
    backImage: File | null;
    expiryDate: string;
  };

  setapplicant: React.Dispatch<React.SetStateAction<string>>;
  test_env: boolean;
  tokenId: string;
  onNext: () => void;
  onPrevious: () => void;
}

export default function StepFour({ userId, formData, test_env, setapplicant, tokenId, onNext, onPrevious }: StepFourProps) {
  const livenessRef = useRef<LivenessCheckRef>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [errors, setErrors] = useState<{
    documentType?: string;
    issuingAuthority?: string;
    gender?:string;
    DateofBirth?:string;
    frontImage?: string;
    expiryDate?: string;
    email?: string;
    ocr?: string;
  }>({});
  const amount = 1.2;
  const handleLivenessPassed = () => {
    setIsVerified(true);
  };
  async function submitDocs() {
    // Clear previous errors
    setErrors({});
    if (test_env) {
      onNext()
      return
    }
    if (livenessRef.current?.isVerified()) {

      // Validate all required fields
      const newErrors: typeof errors = {};

      if (!formData.documentType) {
        newErrors.documentType = 'Document type is required';
      }

      if (!formData.issuingAuthority?.trim()) {
        newErrors.issuingAuthority = 'Issuing authority is required';
      }

      if (!formData.frontImage) {
        newErrors.frontImage = 'Front side image is required';
      }

      if (!formData.expiryDate) {
        newErrors.expiryDate = 'Expiry date is required';
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }
      console.log(errors)
    

   

    



      // Extract first and last name
 


 

      formData.FirstName = formData.FirstName || "";
      formData.LastName = formData.LastName || "";

      // Try to get Date of Birth from various possible fields
      setIsVerified(false);


     
      const applicant = await createApplicant(formData.FirstName, formData.LastName,formData.DateofBirth, formData.email, userId,formData.gender);
      if (!applicant) return "Create applicant first.";
     
      setapplicant(applicant)
      try {
        // Upload front, back, and selfie files
        console.log("file step")

        const front_id = formData.frontImage ? await upload(formData.frontImage) : undefined;
        const back_id = formData.backImage ? await upload(formData.backImage) : undefined;
        //const selfie_id = selfieFile ? await upload(selfieFile) : undefined;
        const dotype = String(formData.documentType)
        console.log(front_id)


        if (!front_id) return alert("Front side is required.");

        // Build payload; omit empty fields
        const payload: Payload = { applicant_id: applicant, type: dotype, front_side_id: front_id, back_side_id: back_id };// selfie_side_id: selfie_id




        // Add optional fields from form
        const docType = String(formData.documentType || "")
        const expiryDate = String(formData.expiryDate || "");
        const authority = String(formData.issuingAuthority || "");






        if (docType) payload.document_number = docType;
        if (expiryDate) payload.expiry_date = expiryDate;
        if (authority) payload.issuing_authority = authority;
        // Send document payload to backend
        const docRes = await fetch("/api/kyc/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!docRes.ok)
          return alert("Document error: ");
        const docJson = await docRes.json();

        console.log("document upload suceess", JSON.stringify(docJson.error ?? docJson))


        // Start verification

        const v = await fetch("/api/kyc/KYCverifications/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            applicant_id: applicant,
            platformUserId: userId, // Pass platform user ID
            email: formData.email, // Pass end-user email
            tokenId: tokenId, // Pass token ID for proof retrieval
          }),
        });
        const jv = await v.json();
        if (v.ok) {
          console.log("proccessed")
        }


        else alert(JSON.stringify(jv.error));

      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error occurred";
        setErrors({ ocr: "Upload failed: " + message });
        return;
      }
      try {
        const response = await updateUserBalance(userId, amount);
        console.log("New Balance:", response.balance);
      } catch (err) {
        console.error(err);
      }



  

        
      finally {
        onNext();
      }

    }


  }


  return (
    <motion.div
      initial={{ opacity: 0, x: -100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      className="w-full md:w-xl md:h-208  flex flex-col items-center jusy md:justify-center gap-5 md:gap-30 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl  py-10 px-8 mb-4"
    >



      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full h-full  "
      >
        <div className="text-2xl sm:text-3xl font-bold text-center  text-white">
          Liveness Check
          <p className="text-white/70 text-center mb-6 sm:mb-8 text-sm sm:text-base">
            Position your face clearly within the frame
          </p>
        </div>
        <LivenessCheck ref={livenessRef} onPassed={handleLivenessPassed} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="w-full flex justify-between gap-3 sm:gap-4"
      >

        <button
          onClick={onPrevious}
          className="py-1.5 px-3 text-gray-500 rounded-lg font-medium hover:bg-gray-300 transition-all duration-200 flex items-center justify-center gap-2 text-sm sm:text-base"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Go back
        </button>
        <button
          onClick={submitDocs}
          disabled={!isVerified}

          className={` py-1.5 px-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 text-sm sm:text-base
            ${!isVerified
              ?'bg-white/20 text-white/40 cursor-not-allowed'
              : 'bg-white text-black hover:bg-white/90'
            
            }`}
        >
          Continue
        </button>




      </motion.div>
    </motion.div>
  );
}