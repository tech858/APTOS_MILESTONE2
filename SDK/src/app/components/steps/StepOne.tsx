import {  useState } from 'react';
import { motion } from 'framer-motion';

interface StepOneProps {
  formData: { email: string; phoneNumber: string, countryCode: string };
  updateFormData: (data: Partial<{ email: string; phoneNumber: string, countryCode: string }>) => void;
  setActive: React.Dispatch<React.SetStateAction<string>>;
  onNext: () => void;

}



export default function StepOne({ formData, updateFormData, setActive, onNext }: StepOneProps) {
  const [errors, setErrors] = useState<{ email?: string; phoneNumber?: string }>({});



  const validateAndNext = () => {
    const newErrors: { email?: string; phoneNumber?: string } = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.phoneNumber.trim() || formData.phoneNumber.trim() === '+') {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\+?[\d\s\-\+\(\)]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Please enter a valid phone number';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onNext();
    }
  };



  return (
    <motion.div
      initial={{ opacity: 0, x: -100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      className="max-w-xl "
    >
      <div className="text-2xl sm:text-3xl font-bold text-center mb-2 text-white">
        Get Started
      </div>
      <p className="text-white/70 text-center mb-6 sm:mb-8 text-sm sm:text-base">
        Enter your contact information to begin verification
      </p>

      <form className=" space-y-4 sm:space-y-6">
        <div className="space-y-2 text-left">
          <label className="text-sm font-medium text-white/80" htmlFor="email">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => {
              updateFormData({ email: e.target.value });
              if (errors.email) setErrors({ ...errors, email: undefined });
            }}
            className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-white/10 border ${errors.email ? "border-purple-500" : "border-white/20"
              } rounded-lg text-white placeholder-white/50 focus:outline-none text-sm sm:text-base`}
            placeholder="your.email@example.com"
          />
          {errors.email && (
            <div className="text-purple-400 text-xs mt-1">{errors.email}</div>
          )}
        </div>





        <div className='flex flex-col items-center justify-between gap-2 pt-2 sm:pt-4'>

          <button
            type="button"
            onClick={validateAndNext}
            className="w-full py-2.5 sm:py-3 px-4 bg-white text-black rounded-lg font-medium hover:bg-gray-300 transition-all duration-200 text-sm sm:text-base"
          >
            Next
          </button>
          <button
            type="button"
            onClick={() => { setActive("Verify") }}
            className=" py-3  text-white/30  hover:text-white/45 rounded-lg font-medium transition-all duration-200 text-sm sm:text-base"
          >
            Already verified?
          </button>

        </div>
      </form>
    </motion.div>

  );
}