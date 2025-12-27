import { motion } from 'framer-motion';

interface StepIndicatorProps {
  currentStep: number;
}

export default function StepIndicator({ currentStep }: StepIndicatorProps) {
  const steps = [
    {
      number: 1,
      label: "Document",
      icon: (
        <svg
          className="w-4 h-4 sm:w-8 sm:h-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 2h6l5 5v13a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14 2v6h6"
          />
        </svg>
      ),
    },
    {
      number: 2,
      label: "Selfie",
      icon: (
        <svg
          className="w-4 h-4 sm:w-8 sm:h-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 7h4l2-3h6l2 3h4v12H3V7z"
          />
          <circle cx="12" cy="13" r="4" />
        </svg>

      ),
    },

    {
      number: 3,
      label: "Liveness",
      icon: (
        <svg
          className="w-4 h-4 sm:w-8 sm:h-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <circle cx="12" cy="12" r="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>

      ),
    },

  ];


  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full flex justify-center "
    >
      <div className="flex  items-center justify-between  w-full md:w-xl">
        {steps.map((step, index) => {
          const isActive = currentStep === step.number;
          const isCompleted = currentStep > step.number;

          return (
            <div key={step.number} className="flex items-center">
              <div className="flex flex-col items-center justify-center  gap-1 sm:gap-2">
                <motion.div
                  initial={false}
                  animate={{ scale: isActive ? 1 : 1 }}
                  transition={{ duration: 0.3 }}
                  className={`
    w-2 h-4 md:w-8 md:h-8 lg:w-10 lg:h-10
    rounded-xl flex items-center justify-center p-4 md:p-6
    font-bold text-base sm:text-lg md:text-xl transition-all
    backdrop-blur-sm border-2 relative overflow-visible
    ${isCompleted
                      ? 'bg-white/5 text-gray-400 border-white/10'
                      : isActive
                        ? 'bg-white/10 text-gray-300 border-white/20'
                        : 'bg-white/5 text-gray-400 border-white/10'
                    }
  `}
                >
                  {(isActive || isCompleted)

                    ? <span className="text-xs md:text-xs lg:text-sm">{step.icon}</span>
                    : step.number
                  }
                </motion.div>


              </div>

              {index < steps.length - 1 && (
                <div className="flex items-center h-full w-full">
                  <motion.div
                    initial={false}
                    animate={{
                      width: isCompleted ? '2.5rem' : '1.25rem',
                      opacity: isCompleted ? 1 : 0.2,
                    }}
                    transition={{ duration: 0.4 }}
                    className=" min-w-[7rem]  md:min-w-[8rem] lg:min-w-[12rem] h-0.5 sm:h-1 mx-1 sm:mx-2 md:mx-3 rounded-full bg-white transition-all"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
