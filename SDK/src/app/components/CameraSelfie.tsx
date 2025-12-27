// components/CameraSelfie.tsx
import { useRef, useState, useImperativeHandle, forwardRef } from 'react';
import Webcam from 'react-webcam';

type Props = {
  onCapture: (image: string) => void;
};

export type CameraSelfieRef = {
  capture: () => boolean;
  retake: () => void;
  isCaptured: () => boolean;
};

const CameraSelfie = forwardRef<CameraSelfieRef, Props>(({ onCapture }, ref) => {
  const webcamRef = useRef<Webcam>(null);
  const [captured, setCaptured] = useState<string | null>(null);
const [isLoaded, setIsLoaded] = useState(false);

  const capture = () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCaptured(imageSrc);
      onCapture(imageSrc);
      return true;
    }
    return false;
  };

  const retake = () => {
    setCaptured(null);
  };

  useImperativeHandle(ref, () => ({
    capture,
    retake,
    isCaptured: () => captured !== null,
  }));

  return (
  <div className="w-full h-full">
    {!captured ? (
      <div key="camera" className="relative w-full h-full rounded-xl bg-white/5 border border-white/10 backdrop-blur-xl">
         {!isLoaded && (
    <div className="w-full h-full rounded-2xl bg-black/20 animate-pulse" />
  )}
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          screenshotQuality={1}
                      mirrored

          videoConstraints={{
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          }}
          onUserMedia={() => setIsLoaded(true)}
    className={`w-full h-full object-cover rounded-2xl transition-opacity duration-300 ${
      isLoaded ? "opacity-100" : "opacity-0"
    }`}
  />

        <div className="absolute inset-0 pointer-events-none bg-black/10"></div>
      </div>
    ) : (
      <div key="image" className="w-full h-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={captured}
          alt="Captured"
          className="w-full h-full object-cover rounded-xl border border-white/10"
        />
      </div>
    )}
  </div>
  );
});

CameraSelfie.displayName = 'CameraSelfie';

export default CameraSelfie;