
import { motion } from "framer-motion";
import Image from "next/image";


interface StepFourProps {
  applicant_id: string;
  formData: {
    FirstName: string,
    LastName: string,
    DateofBirth: string,
    email: string,
    documentType: string;
    issuingAuthority: string;
    frontImage: File | null;
    backImage: File | null;
    expiryDate: string;
  };
   Pending:string;
  token: string;
  onNext: () => void;
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function Completion({ applicant_id: _applicant_id, Pending: _Pending, token, onNext }: StepFourProps) {

  async function submitDocs() {
    // Store token in localStorage for convenience (but database is source of truth)
    if (token) {
      localStorage.setItem('zkyc_token', token);
      // Don't set registration_completed flag - database will track this
    }
    // Trigger waiting/polling state instead of redirecting
    onNext();
  }
  return (
   <motion.div
  initial={{ opacity: 0, scale: 0.9 }}
  animate={{ opacity: 1, scale: 1 }}
  transition={{ duration: 0.5, type: "spring" }}
  className="
    w-full 
    md:w-xl 
    md:h-[52rem]
    flex flex-col 
    items-center 
    md:justify-between
    gap-3 md:6
    rounded-2xl 
    bg-white/5 
    backdrop-blur-xl 
    border border-white/10 
    shadow-xl  
    py-6 px-6 
  "
>
  <Image src="/abstractShape.svg" alt="Abstract shape" width={240} height={240} className="w-50 md:w-60" />

  <div className="flex flex-col items-center justify-center gap-4">
    <motion.h2
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.4 }}
      className="text-3xl md:text-5xl font-bold mb-2 text-white"
    >
      zKYC Completed!
    </motion.h2>

    <motion.p
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4, duration: 0.4 }}
      className="text-gray-300 text-center text-base md:text-lg mb-4"
    >
      Your verification has been submitted.
    </motion.p>
  </div>



  <motion.button
    onClick={submitDocs}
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
    Check your status
  </motion.button>

  <motion.h2
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.3, duration: 0.4 }}
    className="font-light text-sm md:text-md text-white"
  >
    Powered by zKpass & zKYC
  </motion.h2>
</motion.div>

  );
}
