import CameraSelfie, { CameraSelfieRef } from '@/app/components/CameraSelfie';
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface StepThreeProps {
  onNext: () => void;
  onPrevious: () => void;
}

export default function StepThree({ onNext, onPrevious }: StepThreeProps) {
  const cameraRef = useRef<CameraSelfieRef>(null);
  const [isCaptured, setIsCaptured] = useState(false);





  return (
    <motion.div
      initial={{ opacity: 0, x: -100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      className="w-full h-sm md:w-xl md:h-[52rem]  flex flex-col items-center justify-center gap-5 md:gap-30 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl  py-10 px-8 mb-4"
    >



      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full md:h-full "
      >
        <div className="text-2xl sm:text-3xl font-bold text-center  text-white">
          Take a Selfie
          <p className="text-white/70 text-center mb-6 sm:mb-8 text-sm sm:text-base">
            Position your face clearly within the frame
          </p>
        </div>
        <CameraSelfie ref={cameraRef} onCapture={() => setIsCaptured(true)} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="w-full flex justify-between gap-3 sm:gap-4"
      >
        {!isCaptured && (
          <button
            onClick={onPrevious}
            className="py-1.5 px-3 text-white  rounded-lg font-medium  flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Go back
          </button>
        )}

        {isCaptured && (
          <button
            onClick={() => {
              cameraRef.current?.retake();   // reset inside component
              setIsCaptured(false);          // reset parent state
            }}
            className="py-1.5 px-3 text-white glass-card rounded-lg font-medium flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            Retake
          </button>

        )}

        <button
          onClick={() => {
            if (isCaptured) {
              onNext();
            } else {
              const ok = cameraRef.current?.capture();
              if (ok) setIsCaptured(true);
            }
          }}
          className="py-1.5 px-3 bg-white text-black rounded-lg font-medium hover:bg-gray-300 transition-all duration-200 flex items-center justify-center gap-2 text-sm sm:text-base"
        >
          {isCaptured ? "Continue" : "Capture"}
                    {isCaptured ? <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg> : ""}

          
        </button>

      </motion.div>
    </motion.div>

  );
}