
import { useRef, useState } from "react";
import { motion } from 'framer-motion';
import { FaRegCalendarAlt } from "react-icons/fa";
import { IoIosClose } from "react-icons/io";

interface StepTwoProps {
  userId: string;
  formData: {
    FirstName: string,
    LastName: string,
    gender: string;
    DateofBirth: string,
    email: string,
    documentType: string;
    issuingAuthority: string;
    frontImage: File | null;
    backImage: File | null;
    expiryDate: string;
  };
  updateFormData: (data: Partial<StepTwoProps['formData']>) => void;
  onNext: () => void;

  onPrevious: () => void;
}
type FormErrors = {
  email?: string;
  documentType?: string;
  issuingAuthority?: string;
  DateofBirth?: string;
  gender?: string;
  frontImage?: string;
  backImage?: string;
  expiryDate?: string;
};

export default function StepTwo({ formData, updateFormData, onNext ,onPrevious}: StepTwoProps) {
  const [errors, setErrors] = useState<{
    FirstName?: string;
    LastName?: string;
    gender?: string;
    documentType?: string;
    issuingAuthority?: string;
    frontImage?: string;
    DateofBirth?: string;
    expiryDate?: string;
    email?: string;
    ocr?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dateRef = useRef<HTMLInputElement | null>(null);
  const DoBRef = useRef<HTMLInputElement | null>(null);



  const handleFileChange = (field: 'frontImage' | 'backImage', file: File | null) => {


    updateFormData({ [field]: file });
    if (field === 'frontImage' && errors.frontImage) {
      setErrors({ ...errors, frontImage: undefined });
    }
  };

  const submitDocs = () => {
    const newErrors: FormErrors = {};
    setIsSubmitting(true);

    // 1. Email
    if (!formData.email || formData.email.trim() === "") {
      newErrors.email = "Email is required";
    }

    // 2. Document Type
    if (!formData.documentType || formData.documentType.trim() === "") {
      newErrors.documentType = "Document type is required";
    }

    // 3. Issuing Authority
    if (!formData.issuingAuthority || formData.issuingAuthority.trim() === "") {
      newErrors.issuingAuthority = "Issuing authority is required";
    }

    // 4. Front Image
    if (!formData.frontImage) {
      newErrors.frontImage = "Front image is required";
    }

    // 5. Back Image (if NOT passport)
    if (formData.documentType !== "PASSPORT" && !formData.backImage) {
      newErrors.backImage = "Back image is required";
    }

    // 6. Expiry Date
    if (!formData.expiryDate) {
      newErrors.expiryDate = "Expiry date is required";
    }

    // If errors exist → stop here
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setIsSubmitting(false);
      return;
    }
    console.log(formData.DateofBirth)

    // ---- Valid → continue
    setIsSubmitting(false);
    onNext();
  };





  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full md:w-xl md:h-[59rem]   items-center rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 shadow-xl  px-6  p-8 mb-4"
    >
      {/* Form */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="text-center mb-10"
      >

        <h2 className="text-3xl sm:text-4xl font-bold mb-3 text-white  ">
          Document Upload
        </h2>
        <p className="text-gray-300 text-md">
          Upload your identification document
        </p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="space-y-6"
      >
        {/* Document Type */}
        <div className="flex gap-5 w-full justify-between">
          <div className="w-full">
            <label className="block text-sm font-semibold text-white mb-2">
              First Name <span className="text-red-500">*</span>
            </label>
            <input
              id="FirstName"
              type="email"
              required
              value={formData.FirstName}
              onChange={(e) => {
                updateFormData({ FirstName: e.target.value });
                if (errors.FirstName) setErrors({ ...errors, FirstName: undefined });
              }}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-white/10  ${errors.FirstName && "border border-red-400"
                } rounded-lg text-white placeholder-white/50  text-sm sm:text-base`}
              placeholder="John"
            />
            {errors.FirstName && (
              <div className=" text-red-400 text-xs mt-1">{errors.FirstName}</div>
            )}
          </div> <div className="w-full">
            <label className="block text-sm font-semibold text-white mb-2">
              Last name <span className="text-red-500">*</span>
            </label>
            <input
              id="LastName"
              type="text"
              required
              value={formData.LastName}
              onChange={(e) => {
                updateFormData({ LastName: e.target.value });
                if (errors.LastName) setErrors({ ...errors, LastName: undefined });
              }}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-white/10  ${errors.LastName && "border border-red-400"
                } rounded-lg text-white placeholder-white/50  text-sm sm:text-base`}
              placeholder="Doe"
            />
            {errors.LastName && (
              <div className=" text-red-400 text-xs mt-1">{errors.LastName}</div>
            )}
          </div>
        </div>
        <div className="flex gap-5 w-full justify-between">
          <div className="w-full">
            <label className="block text-sm font-semibold text-white mb-2">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => {
                updateFormData({ email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-white/10  ${errors.email && "border border-red-400"
                } rounded-lg text-white placeholder-white/50  text-sm sm:text-base`}
              placeholder="your.email@example.com"
            />
            {errors.email && (
              <div className=" text-red-400 text-xs mt-1">{errors.email}</div>
            )}
          </div>
          <div className="w-full">
            <label className="block text-sm text-white font-semibold mb-2">
              Date of birth <span className="text-red-400">*</span>
            </label>

            <div className="relative">
              <input
                ref={DoBRef}
                type="date"
                value={formData.DateofBirth}

                onChange={(e) => {
                  const value = e.target.value;

                  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                    updateFormData({ DateofBirth: value });
                    return;
                  }

                  const [year, month, day] = value.split("-").map(Number);
                  const selectedDate = new Date(year, month - 1, day);

                  const tomorrow = new Date();
                  tomorrow.setDate(tomorrow.getDate() + 1);
                  tomorrow.setHours(0, 0, 0, 0);

                  if (selectedDate <= tomorrow) {
                    setErrors({
                      ...errors,
                      DateofBirth: "Expiry date must be from tomorrow onwards",
                    });
                    updateFormData({ DateofBirth: value });
                    return;
                  }

                  updateFormData({ DateofBirth: value });

                  if (errors.DateofBirth) {
                    setErrors({ ...errors, DateofBirth: undefined });
                  }
                }}
                className={`w-full px-4 pr-12 py-3 bg-white/5 border rounded-xl  transition-all text-white backdrop-blur-sm ${errors.expiryDate ? "border-red-500/50" : "border-white/10"
                  }`}
              />

              {/* CLICKABLE calendar icon */}
              <button
                type="button"
                onClick={() => DoBRef.current?.showPicker()}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition"
              >
                <FaRegCalendarAlt size={18} />
              </button>
            </div>

            
          </div>
        </div>
        <div className="flex gap-5 w-full justify-between">

        <div className="w-full">
          <label className="block text-sm font-semibold text-white mb-2">
            Document Type <span className="text-red-400">*</span>
          </label>
          <select
            required
            value={formData.documentType}
            onChange={(e) => {
              updateFormData({ documentType: e.target.value });
              if (errors.documentType) setErrors({ ...errors, documentType: undefined });
            }}
            className={`w-full px-4 py-3 bg-white/5 border rounded-xl  transition-all text-white backdrop-blur-sm ${errors.documentType ? 'border-red-500/50' : 'border-white/10'
              }`}
          >
            <option value="">Select type</option>
            <option value="GOVERNMENT_ID">Government ID</option>
            <option value="PASSPORT">Passport</option>
            <option value="DRIVERS_LICENSE">Driver License</option>
          </select>
          {errors.documentType && (
            <p className="text-xs sm:text-sm text-red-400 mt-1">{errors.documentType}</p>
          )}
        </div>

        <div className="w-full">
          <label className="block text-sm font-semibold text-white mb-2">
            Gender <span className="text-red-400">*</span>
          </label>
          <select
            required
            value={formData.gender}
            onChange={(e) => {
              updateFormData({ gender: e.target.value });
              if (errors.gender) setErrors({ ...errors, gender: undefined });
            }}
            className={`w-full px-4 py-3 bg-white/5 border rounded-xl  transition-all text-white backdrop-blur-sm ${errors.gender ? 'border-red-500/50' : 'border-white/10'
              }`}
          >
            <option value="">Gender</option>
            <option value="M">Male</option>
            <option value="F">Female</option>
            
          </select>
          {errors.gender && (
            <p className="text-xs sm:text-sm text-red-400 mt-1">{errors.gender}</p>
          )}
        </div>
</div>
        {/* Issuing Authority */}
        <div>
          <label className="block text-sm font-semibold text-white mb-2">
            Issuing Authority <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.issuingAuthority}
            onChange={(e) => {
              updateFormData({ issuingAuthority: e.target.value });
              if (errors.issuingAuthority) setErrors({ ...errors, issuingAuthority: undefined });
            }}
            className={`w-full px-4 py-3 bg-white/5 border rounded-xl   transition-all text-white placeholder-gray-400 backdrop-blur-sm ${errors.issuingAuthority ? 'border-red-500/50' : 'border-white/10'
              }`}
            placeholder="e.g., Department of State"
          />
          {errors.issuingAuthority && (
            <p className="text-xs sm:text-sm text-red-400 mt-1">{errors.issuingAuthority}</p>
          )}
        </div>

        {/* File Uploads */}
        <div className={`grid gap-4 ${formData.documentType === "PASSPORT" ? "sm:grid-cols-1" : "sm:grid-cols-2"}`}>
          <div>
            <label className="block text-sm font-semibold text-white mb-2">
              Front Side <span className="text-red-400">*</span>
            </label>

            {/* Show input only when no image is selected */}
            {!formData.frontImage && (
              <div className="relative">
                <label
                  htmlFor="frontImageInput"
                  className={`flex flex-col items-center justify-center w-full h-36 cursor-pointer rounded-xl border transition-all backdrop-blur-sm 
      ${errors.frontImage ? 'border-red-500/50 bg-red-500/5' : 'border-white/10 bg-white/5'}
      `}
                >
                  <span className="text-lg text-purple-200 font-medium">Click to upload</span>
                  <span className="text-[11px] text-white/60">PNG, JPG, WEBP</span>
                </label>

                <input
                  id="frontImageInput"
                  type="file"
                  required
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;

                    if (file) {
                      const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
                      const fileExtension = file.name.toLowerCase().split(".").pop();
                      const validExtensions = ["png", "jpg", "jpeg", "webp"];

                      if (
                        !validTypes.includes(file.type) &&
                        !validExtensions.includes(fileExtension || "")
                      ) {
                        setErrors({
                          ...errors,
                          frontImage: "Only PNG, JPG, and WEBP images are allowed",
                        });
                        e.target.value = "";
                        return;
                      }
                    }

                    handleFileChange("frontImage", file);
                  }}
                  className="hidden"
                />
              </div>

            )}

            {errors.frontImage && (
              <p className="text-xs sm:text-sm text-red-400 mt-1">{errors.frontImage}</p>
            )}

            {/* Image Preview - only shown when image is selected */}
            {formData.frontImage && (
              <div className="relative w-full max-w-xs mx-auto  sm:mx-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={URL.createObjectURL(formData.frontImage)}
                  alt="Front side preview"
                  className="w-full h-auto max-h-48 object-contain rounded-lg border border-white/10 bg-white/5"
                />
                <button
                  type="button"
                  onClick={() => handleFileChange('frontImage', null)}
                  className="absolute -top-0 -right-0 w-9 h-9 
                                bg-gradient-to-tr from-transparent via-gray-600 to-gray-900 
                                text-white rounded-lg flex items-center justify-center text-3xl
                                transition-colors leading-none"
                  aria-label="Remove image"
                >
                  <IoIosClose />

                </button>
              </div>
            )}
          </div>
          {formData.documentType !== "PASSPORT" &&
            <div>
              <label className="block text-sm text-white font-semibold mb-2">
                Back Side
              </label>

              {/* Show input only when no image is selected */}
              {!formData.backImage && (
                <div className="relative">
                  <label
                    htmlFor="backImageInput"
                    className="flex flex-col items-center justify-center w-full h-36 cursor-pointer rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm "
                  >
                    <span className="text-lg text-purple-200 font-medium">Click to upload</span>
                    <span className="text-[11px] text-white/60">PNG, JPG, WEBP</span>
                  </label>

                  <input
                    id="backImageInput"
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;

                      if (file) {
                        const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
                        const fileExtension = file.name.toLowerCase().split(".").pop();
                        const validExtensions = ["png", "jpg", "jpeg", "webp"];

                        if (
                          !validTypes.includes(file.type) &&
                          !validExtensions.includes(fileExtension || "")
                        ) {
                          alert("Only PNG, JPG, and WEBP images are allowed");
                          e.target.value = "";
                          return;
                        }
                      }

                      handleFileChange("backImage", file);
                    }}
                    className="hidden"
                  />
                </div>

              )}

              {/* Image Preview - only shown when image is selected */}
              {formData.backImage && (
                <div className="relative w-full max-w-xs mx-auto sm:mx-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={URL.createObjectURL(formData.backImage)}
                    alt="Back side preview"
                    className="w-full h-auto max-h-48 object-contain rounded-lg border border-white/10 bg-white/5"
                  />
                  <button
                    type="button"
                    onClick={() => handleFileChange('backImage', null)}
                    className="absolute -top-0 -right-0 w-9 h-9 
                                bg-gradient-to-tr from-transparent via-gray-600 to-gray-900 
                                text-white rounded-lg flex items-center justify-center text-3xl
                                transition-colors leading-none"                      aria-label="Remove image"
                  >
                    <IoIosClose />

                  </button>
                </div>
              )}
            </div>
          }
        </div>

        {/* Expiry Date */}
        <div>
          <label className="block text-sm text-white font-semibold mb-2">
            Expiry Date <span className="text-red-400">*</span>
          </label>

          <div className="relative">
            <input
              ref={dateRef}
              type="date"
              value={formData.expiryDate}
              min={(() => {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                return tomorrow.toISOString().split("T")[0];
              })()}
              onChange={(e) => {
                const value = e.target.value;

                if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                  updateFormData({ expiryDate: value });
                  return;
                }

                const [year, month, day] = value.split("-").map(Number);
                const selectedDate = new Date(year, month - 1, day);

                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                tomorrow.setHours(0, 0, 0, 0);

                if (selectedDate <= tomorrow) {
                  setErrors({
                    ...errors,
                    expiryDate: "Expiry date must be from tomorrow onwards",
                  });
                  updateFormData({ expiryDate: value });
                  return;
                }

                updateFormData({ expiryDate: value });

                if (errors.expiryDate) {
                  setErrors({ ...errors, expiryDate: undefined });
                }
              }}
              className={`w-full px-4 pr-12 py-3 bg-white/5 border rounded-xl  transition-all text-white backdrop-blur-sm ${errors.expiryDate ? "border-red-500/50" : "border-white/10"
                }`}
            />

            {/* CLICKABLE calendar icon */}
            <button
              type="button"
              onClick={() => dateRef.current?.showPicker()}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition"
            >
              <FaRegCalendarAlt size={18} />
            </button>
          </div>

          {errors.expiryDate && (
            <p className="text-xs sm:text-sm text-red-400 mt-1">
              {errors.expiryDate}
            </p>
          )}
        </div>



        {/* OCR Error Display */}


        {/* Submit Button */}
        <div className="flex gap-3 items-center justify-center">
<motion.button
            whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
            whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
            onClick={onPrevious}
       
            className="w-full py-2.5 sm:py-3 px-4  text-white rounded-lg font-medium  transition-all duration-200 text-sm sm:text-base text-left"
          >
              
            
              <>
                Already has a proof

              </>
           
          </motion.button>
          <motion.button
            whileHover={{ scale: isSubmitting ? 1 : 1.02 }}
            whileTap={{ scale: isSubmitting ? 1 : 0.98 }}
            onClick={submitDocs}
            disabled={isSubmitting}
            className="w-full py-2.5 sm:py-3 px-4 bg-white text-black rounded-lg font-medium hover:bg-gray-300 transition-all duration-200 text-sm sm:text-base"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </>
            ) : (
              <>
                Continue

              </>
            )}
          </motion.button>
        </div>

      </motion.div>
    </motion.div>
  );
}