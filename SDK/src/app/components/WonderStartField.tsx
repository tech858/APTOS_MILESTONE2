import React from 'react';

interface WonderStarfieldProps {
  children: React.ReactNode;
  className?: string;
}

export default function WonderStarfield({ children, className = "" }: WonderStarfieldProps) {
  return (
  <div className={`hero-bg relative o ${className}`}>
      <style>{`
        .hero-bg {
          --purple: 168, 85, 247;
          --blue: 96, 165, 250;
          --pink: 244, 114, 182;
          background: #020108;
          position: relative;
        }

        .hero-bg::before {
          content: '';
          position: absolute;
          inset: -10%;
          background:
            radial-gradient(ellipse 100% 80% at 30% 40%, rgba(var(--purple), 0.2), transparent 50%),
            radial-gradient(ellipse 80% 100% at 70% 60%, rgba(var(--blue), 0.15), transparent 50%),
            radial-gradient(circle at 50% 80%, rgba(var(--pink), 0.12), transparent 40%),
            linear-gradient(to bottom, #020108 20%, transparent 60%, rgba(var(--purple), 0.08) 100%);
          z-index: 1;
          pointer-events: none;
          animation: glow-pulse 8s ease-in-out infinite alternate;
        }

        .hero-bg::after {
          content: '';
          position: absolute;
          inset: -10%;
          background-image:
            radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,0.9), transparent),
            radial-gradient(0.5px 0.5px at 45% 32%, rgba(255,255,255,0.8), transparent),
            radial-gradient(1.5px 1.5px at 78% 67%, rgba(96, 165, 250, 0.9), transparent),
            radial-gradient(0.5px 0.5px at 23% 89%, rgba(255,255,255,0.7), transparent),
            radial-gradient(1px 1px at 91% 24%, rgba(244, 114, 182, 0.85), transparent),
            radial-gradient(0.5px 0.5px at 34% 71%, rgba(255,255,255,0.8), transparent),
            radial-gradient(1px 1px at 67% 8%, white, transparent),
            radial-gradient(0.5px 0.5px at 8% 54%, rgba(255,255,255,0.75), transparent),
            radial-gradient(1.5px 1.5px at 29% 91%, rgba(168, 85, 247, 0.9), transparent),
            radial-gradient(1px 1px at 88% 43%, white, transparent),
            radial-gradient(1.5px 1.5px at 56% 12%, rgba(244, 114, 182, 0.9), transparent),
            radial-gradient(1px 1px at 14% 64%, white, transparent),
            radial-gradient(1px 1px at 73% 86%, rgba(96, 165, 250, 0.9), transparent),
            radial-gradient(2px 2px at 41% 55%, white, transparent 3px),
            radial-gradient(2px 2px at 82% 19%, rgba(96, 165, 250, 1), transparent 3px),
            radial-gradient(2px 2px at 19% 38%, rgba(244, 114, 182, 0.95), transparent 3px);
          background-repeat: repeat;
          background-size: 600px 600px, 800px 800px;
          opacity: 1;
          animation: move-stars 200s linear infinite, twinkle 4s ease-in-out infinite alternate;
          z-index: 2;
          pointer-events: none;
        }

        .hero-bg-effects {
          position: absolute;
          inset: 0;
          z-index: 3;
          pointer-events: none;
        }

        .shooting-star {
          position: absolute;
          width: 5px;
          height: 5px;
          background: white;
          border-radius: 50%;
          box-shadow: 0 0 10px 3px rgba(255, 255, 255, 0.9);
          pointer-events: none;
        }

        .shooting-star::after {
          content: '';
          position: absolute;
          top: 0;
          right: 5px;
          width: 150px;
          height: 3px;
          background: linear-gradient(to right, rgba(255, 255, 255, 0.9), transparent);
        }

        .shooting-star:nth-of-type(1) { 
          top: 15%; 
          left: 10%; 
          animation: shoot 2.5s ease-out 0.5s infinite;
        }
        .shooting-star:nth-of-type(2) { 
          top: 50%; 
          left: 70%; 
          animation: shoot 2.8s ease-out 1.8s infinite;
          background: rgb(96, 165, 250);
        }
        .shooting-star:nth-of-type(3) { 
          top: 30%; 
          left: 40%; 
          animation: shoot 2.6s ease-out 3.2s infinite;
          background: rgb(244, 114, 182);
        }
        .shooting-star:nth-of-type(4) { 
          top: 70%; 
          left: 20%; 
          animation: shoot 2.7s ease-out 4.5s infinite;
        }
        .shooting-star:nth-of-type(5) { 
          top: 40%; 
          left: 80%; 
          animation: shoot 2.9s ease-out 5.8s infinite;
          background: rgb(168, 85, 247);
        }

        .constellation {
          position: absolute;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }

        .constellation line {
          stroke: rgba(255, 255, 255, 0.15);
          stroke-width: 1;
          animation: fade-line 6s ease-in-out infinite alternate;
        }

        .constellation circle {
          fill: white;
          opacity: 0.6;
          animation: pulse-star 3s ease-in-out infinite alternate;
        }

        .constellation:nth-of-type(1) line {
          animation-delay: 0s;
        }

        .constellation:nth-of-type(2) line {
          animation-delay: 1s;
        }
        
        .constellation:nth-of-type(2) circle {
          animation-delay: 1.5s;
        }

        .constellation:nth-of-type(3) line {
          animation-delay: 2s;
        }

        @keyframes move-stars {
          from { transform: translate(0, 0); }
          to { transform: translate(-200px, -200px); }
        }

        @keyframes twinkle {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }

        @keyframes glow-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        @keyframes shoot {
          0% { 
            transform: translate(0, 0) rotate(-45deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          100% { 
            transform: translate(-400px, 400px) rotate(-45deg);
            opacity: 0;
          }
        }

        @keyframes fade-line {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.4; }
        }

        @keyframes pulse-star {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        /* Your glassmorphism styling */
        .glass-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
        }
      `}</style>

      {/* Effects container */}
      <div className="hero-bg-effects">
        {/* Shooting stars */}
        <div className="shooting-star"></div>
        <div className="shooting-star"></div>
        <div className="shooting-star"></div>
        <div className="shooting-star"></div>
        <div className="shooting-star"></div>

        {/* Constellation 1 */}
        <svg className="constellation" style={{ opacity: 0.3 }}>
          <line x1="20%" y1="25%" x2="28%" y2="30%" />
          <line x1="28%" y1="30%" x2="35%" y2="28%" />
          <line x1="28%" y1="30%" x2="30%" y2="38%" />
          <line x1="30%" y1="38%" x2="38%" y2="40%" />
          <circle cx="20%" cy="25%" r="2" />
          <circle cx="28%" cy="30%" r="2.5" />
          <circle cx="35%" cy="28%" r="2" />
          <circle cx="30%" cy="38%" r="2" />
          <circle cx="38%" cy="40%" r="2" />
        </svg>

        {/* Constellation 2 */}
        <svg className="constellation" style={{ opacity: 0.25 }}>
          <line x1="70%" y1="20%" x2="75%" y2="28%" />
          <line x1="75%" y1="28%" x2="80%" y2="25%" />
          <line x1="75%" y1="28%" x2="78%" y2="35%" />
          <circle cx="70%" cy="20%" r="2" />
          <circle cx="75%" cy="28%" r="2.5" />
          <circle cx="80%" cy="25%" r="2" />
          <circle cx="78%" cy="35%" r="2" />
        </svg>

        {/* Constellation 3 */}
        <svg className="constellation" style={{ opacity: 0.2 }}>
          <line x1="15%" y1="65%" x2="22%" y2="70%" />
          <line x1="22%" y1="70%" x2="25%" y2="78%" />
          <line x1="22%" y1="70%" x2="30%" y2="68%" />
          <circle cx="15%" cy="65%" r="2" />
          <circle cx="22%" cy="70%" r="2.5" />
          <circle cx="25%" cy="78%" r="2" />
          <circle cx="30%" cy="68%" r="2" />
        </svg>
      </div>

      {/* Children content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}