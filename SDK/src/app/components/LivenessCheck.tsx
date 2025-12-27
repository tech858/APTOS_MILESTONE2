import { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback, useMemo } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';

type Props = {
  onPassed: () => void;
};

export type LivenessCheckRef = {
  isVerified: () => boolean;
  isReady: () => boolean;
};

const LivenessCheck = forwardRef<LivenessCheckRef, Props>(({ onPassed }, ref) => {
  const webcamRef = useRef<Webcam>(null);
  const [status, setStatus] = useState('Loading face model...');
  const positions = useRef<number[]>([]);
  const [livePassed, setLivePassed] = useState(false);
  const detectionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [exposureStatus, setExposureStatus] = useState<'normal' | 'too_bright'>('normal');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraKey, setCameraKey] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const detectorOptions = useMemo(
    () => new faceapi.TinyFaceDetectorOptions({ inputSize: 224 }),
    []
  );
  const checkExposure = useCallback((video: HTMLVideoElement): boolean => {
    // Check if video has valid dimensions
    if (!video.videoWidth || !video.videoHeight) {
      return true; // Return true to not block detection, just skip exposure check
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return true;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    try {
      ctx.drawImage(video, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      let totalBrightness = 0;
      const pixelCount = data.length / 4;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Calculate perceived brightness
        const brightness = (0.299 * r + 0.587 * g + 0.114 * b);
        totalBrightness += brightness;
      }

      const avgBrightness = totalBrightness / pixelCount;

      // Threshold: if average brightness > 200 (out of 255), it's too bright
      if (avgBrightness > 200) {
        if (exposureStatus !== 'too_bright') {
          setExposureStatus('too_bright');
          setStatus('Too much light - please adjust lighting');
        }
        return false;
      } else {
        if (exposureStatus === 'too_bright') {
          setExposureStatus('normal');
          setStatus("Turn your head left and right until it's validated.");
        }
        return true;
      }
    } catch (error) {
      console.error('Error checking exposure:', error);
      return true; // If error occurs, don't block detection
    }
  }, [exposureStatus]);

  const startDetection = useCallback(() => {
    if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
    if (livePassed) return;

    detectionIntervalRef.current = setInterval(async () => {
      const video = webcamRef.current?.getScreenshot
        ? document.querySelector('video')
        : null;

      if (video && (video as HTMLVideoElement).videoWidth > 0) {
        // Check exposure first
        const exposureOk = checkExposure(video as HTMLVideoElement);

        // Only proceed with face detection if exposure is acceptable
        if (!exposureOk) {
          // Clear positions if exposure is bad
          positions.current = [];
          return;
        }

        const res = await faceapi.detectSingleFace(video, detectorOptions); if (res && !livePassed) {
          const x = res.box.x + res.box.width / 2;
          positions.current.push(x);
          if (positions.current.length > 30) {
            const arr = positions.current;
            const delta = Math.max(...arr) - Math.min(...arr);
            if (delta > 50) {
              clearInterval(detectionIntervalRef.current!);
              setLivePassed(true);
              setStatus('Liveness verified');
              onPassed();
            } else {
              arr.shift();
            }
          }
        }
      }
    }, 200);
  }, [livePassed, onPassed, checkExposure]);

  const refreshCamera = useCallback(() => {
    // Reset all states
    setLivePassed(false);
    positions.current = [];
    setExposureStatus('normal');

    // Force webcam remount by changing key
    setCameraKey(prev => prev + 1);

    // Restart detection after a brief delay to allow camera to reinitialize
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }
    setTimeout(() => {
      startDetection();
    }, 500);
  }, [startDetection]);

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = '/models';
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      setStatus(
        "Turn your head left and right until it's validated."
      );
      startDetection();
    };
    loadModels();

    return () => {
      if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
    };
  }, [startDetection]);

  useImperativeHandle(ref, () => ({
    isVerified: () => livePassed,
    isReady: () => status !== 'Loading face model...',
  }));

  return (
    <>


      <div className="flex flex-col w-full h-full " style={{ fontFamily: 'Neue Montreal, sans-serif' }}>
        {/* Instruction */}
        <p className="text-white/70 text-base sm:text-lg mb-4">{status}</p>

        {/* Webcam / Capture Container */}
        <div className="relative w-full h-full rounded-xl   border border-white/10 backdrop-blur-xl">
          {/* Refresh Button */}
          <button
            onClick={refreshCamera}
            className="absolute top-8 right-3 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-sm flex items-center justify-center transition-colors duration-200"
            aria-label="Refresh camera"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          {!isLoaded && (
            <div className="w-full h-full rounded-2xl bg-black/20 animate-pulse" />
          )}

          <Webcam
            key={cameraKey}
            ref={webcamRef}
            audio={false}
            mirrored
            videoConstraints={{
              facingMode: "user",
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }}
            onUserMedia={() => setIsLoaded(true)}
            className={`w-full h-full object-cover rounded-2xl transition-opacity duration-300 ${isLoaded ? "opacity-100" : "opacity-0"
              }`}
          />

          {/* Overlay for indicators */}
          <div className="absolute inset-0 pointer-events-none z-10">
            {/* Movement Indicators */}
            {!livePassed && exposureStatus === 'normal' && (
              <>




              </>
            )}

            {/* Warning icon for too much light */}
            {exposureStatus === 'too_bright' && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="w-32 h-32 rounded-full border-4 border-yellow-400/50 flex items-center justify-center bg-black/30">
                  <svg className="w-20 h-20 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              </div>
            )}

            {/* Checkmark if live passed */}
            {livePassed && (
              <div className="absolute bottom-18 lg:bottom-13 right-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white/20 text-white">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
});

LivenessCheck.displayName = 'LivenessCheck';

export default LivenessCheck;