import { motion } from "framer-motion";
import Image from "next/image";

interface VerificationFailureProps {
  onTryAgain: () => void;
  onGoBack: () => void;
}

export default function VerificationFailure({ onTryAgain, onGoBack }: VerificationFailureProps) {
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
          className="text-3xl md:text-5xl font-bold mb-2 text-white"
        >
          Verification Failed
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="text-gray-300 text-center text-base md:text-lg mb-2"
        >
          The proof hash does not match any records in our database.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          className="text-gray-400 text-center text-sm md:text-base mb-4"
        >
          Please ensure you uploaded the correct JSON file or try again.
        </motion.p>
      </div>

      <div className="w-full flex flex-col gap-3 mt-2">
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          onClick={onTryAgain}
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
          Try Again
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.4 }}
          onClick={onGoBack}
          className="
            w-full 
            text-md 
            bg-white/10 
            text-white  
            py-4 
            rounded-xl  
            transition-all 
            duration-200 
            font-semibold 
            flex items-center justify-center gap-2 
            border border-white/20
            hover:bg-white/20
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

